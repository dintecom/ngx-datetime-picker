import { createFields, NgxDateTimeFields, toUtcTime, withTimeOf } from '../../utils/date-fields';
import { isHour12Cycle, latinDigitsOf, stripDirectionality } from '../../utils/locale-utils';
import type { DateTimeCalendar } from '../calendars/date-time-calendar';

/** The parts of an Intl format that parseIntlFormat reads from the text. */
type IntlField = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second' | 'dayPeriod';

/** How the texts of a formatter are read: its digits, its names and its literals */
interface IntlTexts {
    /** The text with the Latin digits and without the directionality characters */
    clean(text: string): string;
    /** The form to compare the names in: the months, AM/PM, the eras. A number is its value: 05 is 5. */
    toKey(text: string): string;
    /** The pattern of a regular expression that matches the text, any whitespace for a whitespace */
    toPattern(text: string): string;
}

/** What the readers of the formatters have to read the hour */
interface IntlHourReader extends IntlTexts {
    /** The keys of the names of AM and PM */
    dayPeriods: string[];
    hourCycle: string | undefined;
}

/** What parseIntlFormat reads of a formatter, made once for it */
interface IntlFormatReader extends IntlHourReader {
    /** Matches the text the formatter writes, with a group for each of the fields */
    regex: RegExp;
    /** The fields of the groups, in their order */
    fields: IntlField[];
    twoDigitYear: boolean;
    /** The keys of the month names, null when the month is a number */
    monthNames: string[] | null;
}

/** The readers of the formatters, null for a formatter of another calendar. A formatter never changes. */
const intlFormatReaders = new WeakMap<Intl.DateTimeFormat, IntlFormatReader | null>();

/**
 * A formatter of Intl for the texts of the dates. One of the 12-hour clock that writes no AM or PM
 * has the hour of the day instead: es-AR writes 13:05:09 as 01:05:09, a text that does not tell the time.
 */
export function createIntlFormatter(
    locale: string,
    options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
    const formatter = new Intl.DateTimeFormat(locale, options);
    return isHour12Cycle(formatter.resolvedOptions().hourCycle) &&
        !formatter.formatToParts(0).some(part => part.type === 'dayPeriod')
        ? new Intl.DateTimeFormat(locale, { ...options, hour12: undefined, hourCycle: 'h23' })
        : formatter;
}

/** The calendars of Intl in the browser, read once */
let intlCalendars: readonly string[] | undefined;

/** Whether Intl has the calendar: its id in the canonical form, 'islamic-civil' and not 'islamicc' */
export function hasIntlCalendar(id: string): boolean {
    intlCalendars ??= Intl.supportedValuesOf('calendar');
    return id === 'gregory' || intlCalendars.includes(id);
}

function intlTextsOf(dtf: Intl.DateTimeFormat): IntlTexts {
    const { locale, numberingSystem } = dtf.resolvedOptions();
    const toLatinDigits = latinDigitsOf(locale, numberingSystem);
    // The adapters strip the directionality characters of the text they write too
    const clean = (text: string) => toLatinDigits(stripDirectionality(text));
    return {
        clean,
        toKey: text => {
            const key = clean(text).replace(/\s+/g, ' ').trim().toLocaleLowerCase(locale);
            return /^[0-9]+$/.test(key) ? String(Number(key)) : key;
        },
        toPattern: text =>
            clean(text)
                .replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
                .replace(/\s+/g, '\\s+'),
    };
}

/** The hour of the day of an hour that the formatter writes: by AM or PM on the 12-hour clock, 24 of h24 is 0 */
function hourOfDay(hours: number, dayPeriod: string | undefined, reader: IntlHourReader): number {
    if (dayPeriod !== undefined && isHour12Cycle(reader.hourCycle)) {
        const period = reader.toKey(dayPeriod);
        const isPm =
            period === reader.dayPeriods[1] ||
            (period !== reader.dayPeriods[0] && period.startsWith('p'));
        return (hours % 12) + (isPm ? 12 : 0);
    }
    return reader.hourCycle === 'h24' ? hours % 24 : hours;
}

/** The year of a 2-digit year: the one of the century that puts it the closest to the base year */
function fullYearOf(twoDigitYear: number, baseYear: number): number {
    return twoDigitYear + Math.round((baseYear - twoDigitYear) / 100) * 100;
}

/** The years that a 2-digit year is one of: the ones around the base year, 49 before it and 50 after */
function twoDigitYearRange(baseYear: number): [number, number] {
    return [baseYear - 49, baseYear + 50];
}

function createIntlFormatReader(dtf: Intl.DateTimeFormat): IntlFormatReader | null {
    const { calendar, hourCycle } = dtf.resolvedOptions();
    if (calendar !== 'gregory') {
        return null;
    }

    const texts = intlTextsOf(dtf);
    const { clean, toKey, toPattern } = texts;
    const toAlternatives = (values: string[]) =>
        [...values]
            .sort((a, b) => b.length - a.length)
            .map(toPattern)
            .join('|');
    // The formatter is in UTC, so it writes the fields of the UTC date as they are
    const partsAt = (month: number, hour: number) =>
        dtf.formatToParts(toUtcTime(createFields(2017, month, 1, hour)));
    const nameAt = (type: IntlField, month: number, hour: number) =>
        partsAt(month, hour).find(part => part.type === type)?.value ?? '';

    const fields: IntlField[] = [];
    let twoDigitYear = false;
    let monthNames: string[] | null = null;
    let dayPeriods: string[] = [];
    let pattern = '';
    for (const part of partsAt(0, 0)) {
        let field: string;
        switch (part.type) {
            case 'year':
                twoDigitYear = clean(part.value).length === 2;
                // Four digits are a year from 1000: Intl writes no leading zero of an earlier one
                field = twoDigitYear ? '[0-9]{2}' : '[1-9][0-9]{3}';
                break;
            case 'month':
                if (/^[0-9]+$/.test(clean(part.value))) {
                    field = '0?[1-9]|1[0-2]';
                } else {
                    const names = Array.from({ length: 12 }, (_, month) =>
                        nameAt('month', month, 0),
                    );
                    monthNames = names.map(toKey);
                    field = toAlternatives(names);
                }
                break;
            case 'day':
                field = '0?[1-9]|[12][0-9]|3[01]';
                break;
            case 'hour':
                field =
                    hourCycle === 'h12'
                        ? '0?[1-9]|1[0-2]'
                        : hourCycle === 'h11'
                          ? '0?[0-9]|1[01]'
                          : hourCycle === 'h24'
                            ? '0?[1-9]|1[0-9]|2[0-4]'
                            : '[01]?[0-9]|2[0-3]';
                break;
            case 'minute':
            case 'second':
                field = '[0-5]?[0-9]';
                break;
            case 'dayPeriod': {
                const names = [nameAt('dayPeriod', 0, 1), nameAt('dayPeriod', 0, 13)];
                dayPeriods = names.map(toKey);
                // AM and PM can be shortened to A and P
                const short = dayPeriods.join() === 'am,pm' ? ['a', 'p'] : [];
                field = toAlternatives([...names, ...short]);
                break;
            }
            case 'literal':
                pattern += toPattern(part.value);
                continue;
            default:
                // Weekday, era, time zone name: any text, it is not read
                pattern += '.+?';
                continue;
        }
        fields.push(part.type);
        pattern += `(${field})`;
    }

    return {
        ...texts,
        regex: new RegExp(`^${pattern}$`, 'i'),
        fields,
        twoDigitYear,
        monthNames,
        dayPeriods,
        hourCycle,
    };
}

/**
 * Reads the fields of the text that the formatter writes,
 * e.g. `13.02.2026, 13:05` for `ru-RU` and the full input format.
 * The text is read by the same formatter that displays the date,
 * so the day and the month are never swapped, unlike with Date.parse.
 * Returns the typed fields only, the adapter makes the date of them (completeFields):
 * the fields may make no real date (31.02.2026). Returns null if the text does not match the format.
 * - The year needs all its digits: 4, or 2 for a 2-digit year format. See getIntlYearRange for the years they give.
 * - Whitespace in the format matches any whitespace,
 *   since Intl puts non-breaking spaces where the user types plain ones.
 * - Digits may be the locale's own or the Latin ones.
 * - Only the Gregorian calendar: parseIntlCalendarText reads the others.
 * @param dtf the formatter the adapter displays the date with, it must be in the UTC time zone
 * @param baseYear the year that a 2-digit year is the closest to: the current one
 */
export function parseIntlFormat(
    value: string,
    dtf: Intl.DateTimeFormat,
    baseYear: number,
): Partial<NgxDateTimeFields> | null {
    const reader = getIntlFormatReader(dtf);
    if (!reader) {
        return null;
    }

    const { fields, monthNames, toKey } = reader;
    const match = reader.regex.exec(reader.clean(value).trim());
    if (!match) {
        return null;
    }

    const textOf = (field: IntlField): string | undefined => {
        const index = fields.indexOf(field);
        return index < 0 ? undefined : match[index + 1];
    };
    const numberOf = (field: IntlField): number | undefined => {
        const text = textOf(field);
        return text === undefined ? undefined : Number(text);
    };

    const year = numberOf('year');

    const monthText = textOf('month');
    const month =
        monthText === undefined
            ? undefined
            : monthNames
              ? monthNames.indexOf(toKey(monthText))
              : Number(monthText) - 1;

    const hours = numberOf('hour');

    return {
        year: year !== undefined && reader.twoDigitYear ? fullYearOf(year, baseYear) : year,
        month,
        date: numberOf('day'),
        hours: hours === undefined ? undefined : hourOfDay(hours, textOf('dayPeriod'), reader),
        minutes: numberOf('minute'),
        seconds: numberOf('second'),
    };
}

function getIntlFormatReader(dtf: Intl.DateTimeFormat): IntlFormatReader | null {
    let reader = intlFormatReaders.get(dtf);
    if (reader === undefined) {
        reader = createIntlFormatReader(dtf);
        intlFormatReaders.set(dtf, reader);
    }
    return reader;
}

/** The parts of a text of a calendar that is not the Gregorian one, in the order of the fields */
const CALENDAR_FIELDS = ['year', 'month', 'day', 'hour', 'minute', 'second'] as const;

/** The parts that tell the year: the name of the era and the number in it, or the Gregorian year and the cyclic name */
const YEAR_PARTS = ['era', 'year', 'relatedYear', 'yearName'];

/** The first year of a Japanese era, as Intl writes it in ja: 平成元年 */
const FIRST_YEAR = '元';

/** The number of a year that Intl writes: 元 is 1 */
function yearNumber(text: string): number {
    return text === FIRST_YEAR ? 1 : Number(text);
}

/** The year 5501 of the Amete Alem era of the Ethiopic calendar is the year 1 of its Amete Mihret era */
const AMETE_ALEM_YEARS = 5500;

/**
 * The year of a year of an era before the one of today, one number for all the eras: the earlier era counts back,
 * its year 1 is the year 0; the Amete Alem era of the Ethiopic calendar counts forward, 5500 AA is the year 0.
 */
export function yearOfEarlierEra(calendarId: string, yearOfEra: number): number {
    return calendarId === 'ethiopic' ? yearOfEra - AMETE_ALEM_YEARS : 1 - yearOfEra;
}

/** What parseIntlCalendarText reads of a formatter, made once for it */
interface IntlCalendarReader extends IntlHourReader {
    /** Matches the text the formatter writes, with a group for each of the parts */
    regex: RegExp;
    /** The types of the parts of the groups, in their order */
    types: string[];
    twoDigitYear: boolean;
}

const intlCalendarReaders = new WeakMap<Intl.DateTimeFormat, IntlCalendarReader>();

function getIntlCalendarReader(dtf: Intl.DateTimeFormat): IntlCalendarReader {
    let reader = intlCalendarReaders.get(dtf);
    if (!reader) {
        const { calendar, hourCycle, year } = dtf.resolvedOptions();
        const texts = intlTextsOf(dtf);
        const sample = dtf.formatToParts(toUtcTime(createFields(2017, 0, 1, 1)));
        const types: string[] = [];
        let pattern = '';
        for (const part of sample) {
            if (part.type === 'literal') {
                pattern += texts.toPattern(part.value);
                continue;
            }
            types.push(part.type);
            // The numbers, and any text for the names: of the months, the eras, the years of a cycle
            pattern += /^(year|relatedYear)$/.test(part.type)
                ? `(-?[0-9]+|${FIRST_YEAR})`
                : /^(day|hour|minute|second|fractionalSecond)$/.test(part.type)
                  ? '([0-9]+)'
                  : '(.+?)';
        }
        const periodAt = (hour: number) =>
            dtf
                .formatToParts(toUtcTime(createFields(2017, 0, 1, hour)))
                .find(part => part.type === 'dayPeriod')?.value ?? '';
        reader = {
            ...texts,
            regex: new RegExp(`^${pattern}$`, 'i'),
            types,
            // By the option: the length of a year of an era tells nothing.
            // A Japanese year is one of its era, japaneseYears() finds the century by the era.
            twoDigitYear: year === '2-digit' && calendar !== 'japanese',
            dayPeriods: [texts.toKey(periodAt(1)), texts.toKey(periodAt(13))],
            hourCycle,
        };
        intlCalendarReaders.set(dtf, reader);
    }
    return reader;
}

/**
 * Reads the text that the formatter writes in a calendar that is not the Gregorian one: the formatter has the calendar.
 * The year comes from the parts that tell it: the era and the year in it, or the Gregorian year of the Chinese calendar.
 * The month is read by the names of the months of the year, a leap one too: Adar II, 闰二月.
 * A field that the format lacks is taken as parseIntlFormat takes it: a smaller one starts its period,
 * a larger one comes from the base.
 * Returns the date and time, null when the text does not match the format or makes no date of the calendar.
 * @param dtf the formatter the adapter displays the date with, in the calendar and in the UTC time zone
 * @param base the date and time the text replaces, or the current ones
 */
export function parseIntlCalendarText(
    value: string,
    dtf: Intl.DateTimeFormat,
    calendar: DateTimeCalendar,
    base: NgxDateTimeFields,
): NgxDateTimeFields | null {
    const reader = getIntlCalendarReader(dtf);
    const match = reader.regex.exec(reader.clean(value).trim());
    if (!match) {
        return null;
    }
    const textOf = (type: string): string | undefined => {
        const index = reader.types.indexOf(type);
        return index < 0 ? undefined : match[index + 1];
    };

    const typed = {
        year: YEAR_PARTS.some(type => textOf(type) !== undefined),
        month: textOf('month') !== undefined,
        day: textOf('day') !== undefined,
        hour: textOf('hour') !== undefined,
        minute: textOf('minute') !== undefined,
        second: textOf('second') !== undefined,
    };
    // A field before the smallest typed one comes from the base, a field after it starts its period
    const smallest = CALENDAR_FIELDS.reduce(
        (last, field, index) => (typed[field] ? index : last),
        -1,
    );
    const fromBase = (field: (typeof CALENDAR_FIELDS)[number]) =>
        CALENDAR_FIELDS.indexOf(field) < smallest;
    const baseDate = calendar.toCalendarDate(base);

    const hour = typed.hour ? Number(textOf('hour')) : fromBase('hour') ? base.hours : 0;
    const hours = hourOfDay(hour, textOf('dayPeriod'), reader);
    const minutes = typed.minute ? Number(textOf('minute')) : fromBase('minute') ? base.minutes : 0;
    const seconds = typed.second ? Number(textOf('second')) : fromBase('second') ? base.seconds : 0;
    if (hours > 23 || minutes > 59 || seconds > 59) {
        return null;
    }

    const yearTexts = YEAR_PARTS.map(type => textOf(type)).map(text =>
        text === undefined ? undefined : reader.toKey(text),
    );
    // The years that the typed ones may be: the number, or the Gregorian year of the Chinese calendar
    let years: number[] = [baseDate.year];
    if (typed.year) {
        const relatedYear = textOf('relatedYear');
        const yearText = textOf('year');
        if (relatedYear !== undefined) {
            years = [Number(relatedYear)];
        } else if (yearText !== undefined) {
            const typedYear = yearNumber(yearText);
            const year = reader.twoDigitYear ? fullYearOf(typedYear, baseDate.year) : typedYear;
            // An era of the Japanese calendar starts with its own year 1, a year of the other calendars
            // is one of the era of today or of an earlier one
            years =
                calendar.id === 'japanese'
                    ? japaneseYears(dtf, reader, textOf('era'), year, base)
                    : [year, yearOfEarlierEra(calendar.id, year)];
        } else {
            // A year of a cycle alone, as 癸卯: the one closest to the base
            years = Array.from(
                { length: 121 },
                (_, index) => baseDate.year + Math.ceil(index / 2) * (index % 2 ? 1 : -1),
            );
        }
    }

    for (const year of years) {
        const date = dateOfYear(year);
        if (date) {
            return date;
        }
    }
    return null;

    /** The date of the typed fields in the year, null when they make none or the year is not the typed one */
    function dateOfYear(year: number): NgxDateTimeFields | null {
        let months: number;
        try {
            months = calendar.getMonthsInYear(year);
        } catch {
            // A year that the calendar does not have
            return null;
        }
        let month = typed.month ? -1 : fromBase('month') ? Math.min(baseDate.month, months - 1) : 0;
        if (typed.month) {
            const monthKey = reader.toKey(textOf('month')!);
            for (let index = 0; index < months && month < 0; index++) {
                const parts = dtf.formatToParts(
                    toUtcTime(calendar.fromCalendarDate({ year, month: index, date: 1 })),
                );
                if (
                    reader.toKey(parts.find(part => part.type === 'month')?.value ?? '') ===
                    monthKey
                ) {
                    month = index;
                }
            }
            if (month < 0) {
                return null;
            }
        }
        const daysInMonth = calendar.getDaysInMonth(year, month);
        const day = typed.day
            ? Number(textOf('day'))
            : fromBase('day')
              ? Math.min(baseDate.date, daysInMonth)
              : 1;
        if (day < 1 || day > daysInMonth) {
            return null;
        }
        const time = createFields(0, 0, 1, hours, minutes, seconds);
        const date = withTimeOf(calendar.fromCalendarDate({ year, month, date: day }), time);
        // The date has the typed year when the formatter writes it the same: the era, the year in it, the cycle
        const written = dtf.formatToParts(toUtcTime(date));
        const sameYear = YEAR_PARTS.every((type, index) => {
            const text = yearTexts[index];
            const part = written.find(other => other.type === type)?.value;
            return text === undefined || (part !== undefined && reader.toKey(part) === text);
        });
        // The Japanese year comes from its era: the first day of a month or a year of a new era may be in the old one,
        // January 1, 1989 for January of Heisei 1
        return !typed.year || sameYear || calendar.id === 'japanese' ? date : null;
    }
}

/**
 * The Gregorian year of a year of an era of the Japanese calendar: the one of a Gregorian year in that era, the nearest
 * to the base, and the number of the year in it. Without an era, the one of the base.
 */
function japaneseYears(
    dtf: Intl.DateTimeFormat,
    reader: IntlCalendarReader,
    era: string | undefined,
    year: number,
    base: NgxDateTimeFields,
): number[] {
    const eraKey = era === undefined ? undefined : reader.toKey(era);
    // July 1: the eras start in any month
    for (let distance = 0; distance <= 1500; distance++) {
        for (const gregorian of distance
            ? [base.year + distance, base.year - distance]
            : [base.year]) {
            const parts = dtf.formatToParts(toUtcTime(createFields(gregorian, 6, 1)));
            const partOf = (type: string) => parts.find(part => part.type === type)?.value;
            if (eraKey === undefined || reader.toKey(partOf('era') ?? '') === eraKey) {
                return [gregorian - yearNumber(reader.clean(partOf('year') ?? '')) + year];
            }
        }
    }
    return [];
}

/**
 * The years of the calendar that the formatter writes and parseIntlCalendarText reads back, null when it takes any.
 * A 2-digit year is one year of a hundred: the ones around the base year, 49 before it and 50 after.
 * A 2-digit Japanese year is any year: its era tells the century.
 * @param baseYear the year of the calendar that a 2-digit year is the closest to: the current one
 */
export function getIntlCalendarYearRange(
    dtf: Intl.DateTimeFormat,
    baseYear: number,
): [number, number] | null {
    return getIntlCalendarReader(dtf).twoDigitYear ? twoDigitYearRange(baseYear) : null;
}

/**
 * The first and the last year that the formatter writes and parseIntlFormat reads back, null when it has no year.
 * - A year of all its digits is typed with four of them: 1000–9999.
 * - A 2-digit year is one year of a hundred: the ones around the base year, 49 before it and 50 after.
 * @param baseYear the year that a 2-digit year is the closest to: the current one
 */
export function getIntlYearRange(
    dtf: Intl.DateTimeFormat,
    baseYear: number,
): [number, number] | null {
    const reader = getIntlFormatReader(dtf);
    if (!reader?.fields.includes('year')) {
        return null;
    }
    return reader.twoDigitYear ? twoDigitYearRange(baseYear) : [1000, 9999];
}
