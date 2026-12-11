import {
    addDays,
    compareFields,
    createFields,
    differenceInDays,
    getDayOfWeek,
    NgxDateTimeFields,
    toUtcTime
} from './date-fields';

/** The parts of an Intl format that parseIntlFormat reads from the text. */
type IntlField =
    | 'year'
    | 'month'
    | 'day'
    | 'hour'
    | 'minute'
    | 'second'
    | 'dayPeriod';

/** What parseIntlFormat reads of a formatter, made once for it */
interface IntlFormatReader {
    /** Matches the text the formatter writes, with a group for each of the fields */
    regex: RegExp;
    /** The fields of the groups, in their order */
    fields: IntlField[];
    twoDigitYear: boolean;
    /** The keys of the month names, null when the month is a number */
    monthNames: string[] | null;
    /** The keys of the names of AM and PM */
    dayPeriods: string[];
    hourCycle: string | undefined;
    /** The text with the Latin digits and without the directionality characters */
    clean(text: string): string;
    /** The form to compare the names in: month names and AM/PM */
    toKey(text: string): string;
}

/** The readers of the formatters, null for a calendar that is not read. A formatter never changes. */
const intlFormatReaders = new WeakMap<Intl.DateTimeFormat, IntlFormatReader | null>();

/**
 * The text without the directionality characters that Intl adds in some locales (ar, he, fa):
 * they are not typed and interfere with parsing.
 */
export function stripDirectionality(text: string): string {
    return text.replace(/[\u200e\u200f\u061c]/g, '');
}

/** Whether the hour cycle of Intl is one of the 12-hour clock */
function isHour12Cycle(hourCycle: string | undefined): boolean {
    return hourCycle === 'h11' || hourCycle === 'h12';
}

/**
 * A formatter of Intl for the texts of the dates. One of the 12-hour clock that writes no AM or PM
 * has the hour of the day instead: es-AR writes 13:05:09 as 01:05:09, a text that does not tell the time.
 */
export function createIntlFormatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    const formatter = new Intl.DateTimeFormat(locale, options);
    return isHour12Cycle(formatter.resolvedOptions().hourCycle) &&
        !formatter.formatToParts(0).some(part => part.type === 'dayPeriod')
        ? new Intl.DateTimeFormat(locale, { ...options, hour12: undefined, hourCycle: 'h23' })
        : formatter;
}

/** The value of the key, made once: the Intl objects of a locale are costly to make */
function cached<V>(cache: Map<string, V>, key: string, create: () => V): V {
    let value = cache.get(key);
    if (value === undefined) {
        value = create();
        cache.set(key, value);
    }
    return value;
}

function createIntlFormatReader(dtf: Intl.DateTimeFormat): IntlFormatReader | null {
    const { locale, calendar, numberingSystem, hourCycle } = dtf.resolvedOptions();
    if (calendar !== 'gregory') {
        return null;
    }

    const toLatinDigits = latinDigitsOf(locale, numberingSystem);
    // The adapters strip the directionality characters of the text they write too
    const clean = (text: string) => toLatinDigits(stripDirectionality(text));
    const toPattern = (text: string) =>
        clean(text)
            .replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
            .replace(/\s+/g, '\\s+');
    const toAlternatives = (texts: string[]) =>
        [...texts]
            .sort((a, b) => b.length - a.length)
            .map(toPattern)
            .join('|');
    const toKey = (text: string) =>
        clean(text)
            .replace(/\s+/g, ' ')
            .trim()
            .toLocaleLowerCase(locale);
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
                    const names = Array.from({ length: 12 }, (_, month) => nameAt('month', month, 0));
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
        regex: new RegExp(`^${pattern}$`, 'i'),
        fields,
        twoDigitYear,
        monthNames,
        dayPeriods,
        hourCycle,
        clean,
        toKey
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
 * - Only the Gregorian calendar is supported, any text is rejected for the other ones.
 * @param dtf the formatter the adapter displays the date with, it must be in the UTC time zone
 * @param baseYear the year that a 2-digit year is the closest to: the current one
 */
export function parseIntlFormat(
    value: string,
    dtf: Intl.DateTimeFormat,
    baseYear: number
): Partial<NgxDateTimeFields> | null {
    const reader = getIntlFormatReader(dtf);
    if (!reader) {
        return null;
    }

    const { fields, monthNames, dayPeriods, hourCycle, toKey } = reader;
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

    let year = numberOf('year');
    if (year !== undefined && reader.twoDigitYear) {
        // The century that puts the year closest to the base one
        year += Math.round((baseYear - year) / 100) * 100;
    }

    const monthText = textOf('month');
    const month =
        monthText === undefined
            ? undefined
            : monthNames
                ? monthNames.indexOf(toKey(monthText))
                : Number(monthText) - 1;

    let hours = numberOf('hour');
    const dayPeriod = textOf('dayPeriod');
    if (hours !== undefined) {
        if (dayPeriod !== undefined && isHour12Cycle(hourCycle)) {
            const period = toKey(dayPeriod);
            const isPm =
                period === dayPeriods[1] ||
                (period !== dayPeriods[0] && period.startsWith('p'));
            hours = (hours % 12) + (isPm ? 12 : 0);
        } else if (hourCycle === 'h24') {
            hours = hours % 24;
        }
    }

    return {
        year,
        month,
        date: numberOf('day'),
        hours,
        minutes: numberOf('minute'),
        seconds: numberOf('second')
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

/**
 * The first and the last year that the formatter writes and parseIntlFormat reads back, null when it has no year.
 * - A year of all its digits is typed with four of them: 1000–9999.
 * - A 2-digit year is one year of a hundred: the ones around the base year, 49 before it and 50 after.
 * @param baseYear the year that a 2-digit year is the closest to: the current one
 */
export function getIntlYearRange(dtf: Intl.DateTimeFormat, baseYear: number): [number, number] | null {
    const reader = getIntlFormatReader(dtf);
    if (!reader?.fields.includes('year')) {
        return null;
    }
    return reader.twoDigitYear ? [baseYear - 49, baseYear + 50] : [1000, 9999];
}

/** The numbers in the digits of a locale, and the digits of the locale read back */
export interface LocaleDigits {
    /** The number in the digits of the locale, `١٣` for 13 in ar-EG, with leading zeros up to minDigits */
    format(value: number, minDigits?: number): string;
    /** The text with the digits of the locale replaced by the Latin ones */
    toLatin(text: string): string;
}

const digitsOfLocales = new Map<string, LocaleDigits>();

/** The digits of the locale, from Intl. The Latin ones for a text that is not a locale. */
export function localeDigits(locale: string): LocaleDigits {
    return cached(digitsOfLocales, locale, () => {
        let formatter: Intl.NumberFormat;
        try {
            formatter = new Intl.NumberFormat(locale || undefined, { useGrouping: false });
        } catch {
            formatter = new Intl.NumberFormat('en-US', { useGrouping: false });
        }
        const options = formatter.resolvedOptions();
        const zero = formatter.format(0);
        return {
            format: (value, minDigits = 1) => {
                const text = formatter.format(value);
                return zero.repeat(Math.max(0, minDigits - text.length)) + text;
            },
            toLatin: latinDigitsOf(options.locale, options.numberingSystem)
        };
    });
}

/** Replaces the digits of the numbering system with the Latin ones, e.g. `٢٠٢٦` with `2026`. */
function latinDigitsOf(locale: string, numberingSystem: string): (text: string) => string {
    if (numberingSystem === 'latn') {
        return text => text;
    }

    const digits = Array.from(
        new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false }).format(9876543210)
    ).reverse();
    if (digits.length !== 10) {
        return text => text;
    }

    return text =>
        Array.from(text, char => {
            const digit = digits.indexOf(char);
            return digit < 0 ? char : String(digit);
        }).join('');
}

/** The week info of Intl.Locale: the browsers have it, the ES2022 lib of TypeScript does not */
interface WeekInfo {
    /** The first day of the week, from 1 (Monday) to 7 (Sunday) */
    firstDay: number;
    /** The days of the year that the week 1 has at least: the browsers no longer give it */
    minimalDays?: number;
}
type LocaleWithWeekInfo = Intl.Locale & { getWeekInfo?(): WeekInfo };

/**
 * The regions where the week 1 has at least 4 days of the year, as in ISO 8601: the minDays of the week data
 * of CLDR. The week 1 of the other regions is the week of January 1.
 */
const FOUR_DAY_FIRST_WEEK_REGIONS = new Set([
    'AD', 'AN', 'AT', 'AX', 'BE', 'BG', 'CH', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FJ', 'FO', 'FR',
    'GB', 'GF', 'GG', 'GI', 'GP', 'GR', 'HU', 'IE', 'IM', 'IS', 'IT', 'JE', 'LI', 'LT', 'LU', 'MC',
    'MQ', 'NL', 'NO', 'PL', 'PT', 'RE', 'RU', 'SE', 'SJ', 'SK', 'SM', 'VA'
]);

// What the functions below gave for a locale. The day period names have AM or PM before the locale.
const firstDaysOfWeek = new Map<string, number>();
const minimalDaysInFirstWeeks = new Map<string, number>();
const dayPeriodNames = new Map<string, string>();
const hour12Locales = new Map<string, boolean>();

/**
 * The first day of the week of the locale, from the week info of Intl: 0 is Sunday, 6 is Saturday.
 * Sunday for a text that is not a locale, and in a browser without the week info.
 */
export function getFirstDayOfWeek(locale: string): number {
    return cached(firstDaysOfWeek, locale, () => {
        try {
            const firstDay = (new Intl.Locale(locale) as LocaleWithWeekInfo).getWeekInfo?.().firstDay;
            // Intl counts the days from 1 (Monday) to 7 (Sunday)
            return firstDay ? firstDay % 7 : 0;
        } catch {
            return 0;
        }
    });
}

/**
 * The days of the year that the week 1 has at least in the locale: 4 for ISO 8601 (de, fr),
 * 1 for the week of January 1 (en-US). Intl took it out of the week info, so it comes from the region
 * of the locale, unless the browser still gives it. 1 for a text that is not a locale.
 */
export function getMinimalDaysInFirstWeek(locale: string): number {
    return cached(minimalDaysInFirstWeeks, locale, () => {
        try {
            const intlLocale: LocaleWithWeekInfo = new Intl.Locale(locale);
            return (
                intlLocale.getWeekInfo?.().minimalDays ||
                (FOUR_DAY_FIRST_WEEK_REGIONS.has(intlLocale.maximize().region ?? '') ? 4 : 1)
            );
        } catch {
            return 1;
        }
    });
}

/**
 * The name of the morning or the afternoon of the 12-hour clock in the locale, from Intl:
 * AM and PM in English, ص and م in Arabic. AM and PM for a text that is not a locale.
 */
export function getDayPeriodName(locale: string, isPM: boolean): string {
    const fallback = isPM ? 'PM' : 'AM';
    return cached(dayPeriodNames, `${fallback} ${locale}`, () => {
        try {
            const parts = new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true, timeZone: 'UTC' })
                .formatToParts(toUtcTime(createFields(2017, 0, 1, isPM ? 13 : 1)));
            // Without the directionality characters, as in the text of the input
            return stripDirectionality(parts.find(part => part.type === 'dayPeriod')?.value ?? '') || fallback;
        } catch {
            // Not a locale
            return fallback;
        }
    });
}

/** Whether the locale has the 12-hour clock, from the hour cycle of Intl. The 24-hour one for a text that is not a locale. */
export function isHour12Locale(locale: string): boolean {
    return cached(hour12Locales, locale, () => {
        try {
            return isHour12Cycle(new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle);
        } catch {
            return false;
        }
    });
}

/**
 * The number of the week of the date in its year. The weeks start on the first day (0 is Sunday),
 * the week 1 is the first one that has at least minimalDays days of the year:
 * ISO 8601 is Monday and 4 days, the US is Sunday and 1 day. A week of the end of December
 * may be the week 1 of the next year, a week of the start of January the last one of the year before.
 */
export function getWeekNumber(
    year: number,
    month: number,
    date: number,
    firstDay: number,
    minimalDays: number
): number {
    const day = createFields(year, month, date);
    const weekStart = addDays(day, -((getDayOfWeek(day) - firstDay + 7) % 7));
    const firstWeekStart = (weekYear: number) => {
        const january1 = createFields(weekYear, 0, 1);
        const daysBefore = (getDayOfWeek(january1) - firstDay + 7) % 7;
        // The week of January 1 is the week 1 when it has enough days of the year
        return addDays(january1, (7 - daysBefore >= minimalDays ? 0 : 7) - daysBefore);
    };
    let weekYear = year + 1;
    while (compareFields(weekStart, firstWeekStart(weekYear)) < 0) {
        weekYear--;
    }
    return differenceInDays(weekStart, firstWeekStart(weekYear)) / 7 + 1;
}
