import { inject, Injectable, InjectionToken, isDevMode } from '@angular/core';
import {
    addDays,
    createFields,
    getDaysInMonth,
    MILLISECONDS_IN_DAY,
    NgxDateTimeFields,
    toUtcTime,
} from '../../../utils/date-fields';
import { hasIntlCalendar, yearOfEarlierEra } from '../../adapters/intl-text';
import { DateTimeCalendar, NgxCalendarDate } from '../date-time-calendar';

/**
 * The id of the calendar of IntlCalendar: the ngxIntlCalendar directive gives the current one of its input,
 * provideNgxIntlCalendar() a fixed one.
 * @docs-private
 */
export const NGX_INTL_CALENDAR_ID = new InjectionToken<() => string>('NGX_INTL_CALENDAR_ID');

/**
 * The calendars of the Gregorian months and days, the year of a calendar is the Gregorian one and the number:
 * the Buddhist year 2569 is 2026, the year 115 of the Republic of China is 2026, the Japanese eras are names.
 */
const GREGORIAN_YEARS: Readonly<Record<string, number>> = {
    gregory: 0,
    japanese: 0,
    buddhist: 543,
    roc: -1911,
};

/** The ids of Intl that the pickers take, by the id that the application gives */
const calendarIds = new Map<string, string>();

/**
 * The id of the calendar in Intl, in its canonical form: 'islamicc' is 'islamic-civil', 'iso8601' is 'gregory'.
 * The Gregorian calendar for an id that Intl has not, with a warning in the development mode.
 */
function resolveCalendarId(id: string): string {
    let resolved = calendarIds.get(id);
    if (resolved === undefined) {
        resolved = canonicalCalendarId(id);
        calendarIds.set(id, resolved);
    }
    return resolved;
}

function canonicalCalendarId(id: string): string {
    try {
        const canonical = new Intl.Locale('und', { calendar: id }).calendar;
        if (canonical && hasIntlCalendar(canonical)) {
            return canonical === 'iso8601' ? 'gregory' : canonical;
        }
    } catch {
        // Not an id of a calendar
    }
    if (isDevMode()) {
        console.warn(
            `IntlCalendar: Intl has no calendar "${id}", the pickers show the Gregorian one.`,
        );
    }
    return 'gregory';
}

/** The days from January 1, 1970: the key of a day */
function dayNumber(fields: NgxDateTimeFields): number {
    return Math.floor(toUtcTime(fields) / MILLISECONDS_IN_DAY);
}

function fieldsOfDay(day: number): NgxDateTimeFields {
    return addDays(createFields(1970, 0, 1), day);
}

/** The day that a year is searched from, its era is the one that the years of the calendar count in */
const REFERENCE_DAY = dayNumber(createFields(2000, 5, 15));

/** What Intl writes of a day in the calendar */
interface DayParts {
    /** The year, one number for all the eras */
    readonly year: number;
    /** The day of the month */
    readonly day: number;
    /** The name of the month in English: it tells a month of one year in another, Adar II of the Hebrew calendar */
    readonly monthName: string;
}

/** The months of a year: the days that they start on, and the day that the next year starts on */
interface YearOfDays {
    readonly starts: readonly number[];
    readonly end: number;
}

/**
 * The years, the months and the days of a calendar of Intl. Intl tells the year, the month and the day of a date,
 * not how long they are: a month is the days from a day 1 to the next one, a year the months of one year number.
 * Made once for a calendar, the years are kept as they are found.
 */
class IntlCalendarDays {
    private readonly formatter: Intl.DateTimeFormat;
    /** The era of the reference day: the years of another era are counted by yearOfEarlierEra() */
    private readonly era: string | undefined;
    private readonly years = new Map<number, YearOfDays>();
    /** The days of an average year, to find a year from another one */
    private readonly yearLength: number;

    constructor(readonly id: string) {
        this.formatter = new Intl.DateTimeFormat('en-US', {
            calendar: id,
            numberingSystem: 'latn',
            timeZone: 'UTC',
            era: 'short',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
        const referenceParts = this.formatter.formatToParts(REFERENCE_DAY * MILLISECONDS_IN_DAY);
        this.era = referenceParts.find(part => part.type === 'era')?.value;
        const { starts, end } = this.yearOfDays(this.yearOf(REFERENCE_DAY));
        this.yearLength = end - starts[0];
    }

    toCalendarDate(fields: NgxDateTimeFields): NgxCalendarDate {
        const day = dayNumber(fields);
        const { year, day: date } = this.partsOf(day);
        const month = this.yearOfDays(year, day).starts.indexOf(day - date + 1);
        return { year, month, date };
    }

    fromCalendarDate({ year, month, date }: NgxCalendarDate): NgxDateTimeFields {
        return fieldsOfDay(this.yearOfDays(year).starts[month] + date - 1);
    }

    getMonthsInYear(year: number): number {
        return this.yearOfDays(year).starts.length;
    }

    getDaysInMonth(year: number, month: number): number {
        const { starts, end } = this.yearOfDays(year);
        return (starts[month + 1] ?? end) - starts[month];
    }

    /** A name that tells the month of one year in another */
    getMonthName(year: number, month: number): string {
        return this.partsOf(this.yearOfDays(year).starts[month]).monthName;
    }

    private partsOf(day: number): DayParts {
        const parts = this.formatter.formatToParts(day * MILLISECONDS_IN_DAY);
        const value = (type: string) => parts.find(part => part.type === type)?.value;
        const relatedYear = value('relatedYear');
        const yearOfEra = Number(value('year'));
        const year =
            // The Chinese and the Korean calendars number a year as the Gregorian one it starts in
            relatedYear !== undefined
                ? Number(relatedYear)
                : value('era') === this.era
                  ? yearOfEra
                  : yearOfEarlierEra(this.id, yearOfEra);
        return { year, day: Number(value('day')), monthName: value('month') ?? '' };
    }

    private yearOf(day: number): number {
        return this.partsOf(day).year;
    }

    /** The first day of the month of the day */
    private monthStartOf(day: number): number {
        return day - this.partsOf(day).day + 1;
    }

    /** The first day of the next month: a month has at least 28 days, but the 13th one of the Coptic calendar */
    private nextMonthStart(start: number): number {
        for (let days = 27; ; days++) {
            const dayOfMonth = this.partsOf(start + days).day;
            if (dayOfMonth !== days + 1) {
                return start + days - dayOfMonth + 1;
            }
        }
    }

    /** The months of the year, found from a day of it, or from the year */
    private yearOfDays(year: number, dayOfYear?: number): YearOfDays {
        let months = this.years.get(year);
        if (!months) {
            const day = dayOfYear ?? this.findDay(year);
            let start = this.monthStartOf(day);
            while (this.yearOf(start - 1) === year) {
                start = this.monthStartOf(start - 1);
            }
            const starts = [start];
            for (;;) {
                const next = this.nextMonthStart(starts[starts.length - 1]);
                if (this.yearOf(next) !== year) {
                    months = { starts, end: next };
                    break;
                }
                starts.push(next);
            }
            this.years.set(year, months);
        }
        return months;
    }

    /**
     * A day of the year: from the reference day by the average year, then from the year next to it over its end
     * or its start. The years differ in length, 353 to 385 days in the Hebrew calendar: an average year may step
     * over a short one.
     */
    private findDay(year: number): number {
        let day = REFERENCE_DAY;
        for (
            let step = 0, found = this.yearOf(day);
            found !== year;
            step++, found = this.yearOf(day)
        ) {
            if (step > 100) {
                throw new RangeError(
                    `IntlCalendar: the calendar "${this.id}" has no year ${year}.`,
                );
            }
            if (Math.abs(year - found) > 1) {
                day += Math.round((year - found) * this.yearLength);
            } else {
                const next = this.yearOfDays(found, day);
                day = found < year ? next.end : next.starts[0] - 1;
            }
        }
        return day;
    }
}

/** The days of a calendar of the Gregorian months and days, see GREGORIAN_YEARS: no Intl to count them */
class GregorianDays {
    constructor(private readonly offset: number) {}

    toCalendarDate({ year, month, date }: NgxDateTimeFields): NgxCalendarDate {
        return { year: year + this.offset, month, date };
    }

    fromCalendarDate({ year, month, date }: NgxCalendarDate): NgxDateTimeFields {
        return createFields(year - this.offset, month, date);
    }

    getMonthsInYear(): number {
        return 12;
    }

    getDaysInMonth(year: number, month: number): number {
        return getDaysInMonth(year - this.offset, month);
    }

    getMonthName(_year: number, month: number): string {
        return String(month);
    }
}

/** The days of the calendars, by their id: the same for all the instances of IntlCalendar */
const calendarDays = new Map<string, IntlCalendarDays | GregorianDays>();

/**
 * A calendar of Intl, any one of CLDR: 'persian', 'islamic-umalqura', 'hebrew', 'buddhist', 'japanese', 'chinese'…
 * The id comes from the ngxIntlCalendar directive or from provideNgxIntlCalendar(): an alias of Intl is its calendar,
 * 'islamicc' is 'islamic-civil'; an id that Intl has not is the Gregorian calendar.
 * A month of the Hebrew and the Chinese calendars keeps its name in another year when it can: Adar II is Adar
 * in a year without Adar I, Adar is Adar II in a year with it.
 */
@Injectable()
export class IntlCalendar extends DateTimeCalendar {
    private readonly source = inject(NGX_INTL_CALENDAR_ID, { optional: true });

    get id(): string {
        return this.source ? resolveCalendarId(this.source()) : 'gregory';
    }

    toCalendarDate(fields: NgxDateTimeFields): NgxCalendarDate {
        return this.days().toCalendarDate(fields);
    }

    fromCalendarDate(date: NgxCalendarDate): NgxDateTimeFields {
        return this.days().fromCalendarDate(date);
    }

    getMonthsInYear(year: number): number {
        return this.days().getMonthsInYear(year);
    }

    getDaysInMonth(year: number, month: number): number {
        return this.days().getDaysInMonth(year, month);
    }

    /** The calendars of the Gregorian year: gregory, japanese, buddhist, roc */
    supportsWeekNumbers(): boolean {
        return Object.hasOwn(GREGORIAN_YEARS, this.id);
    }

    /** The month of the same name in the other year, a leap month the one it repeats, otherwise the same place */
    override addYears(fields: NgxDateTimeFields, amount: number): NgxDateTimeFields {
        const days = this.days();
        const { year, month } = this.toCalendarDate(fields);
        const target = year + amount;
        const name = days.getMonthName(year, month);
        const names = Array.from({ length: days.getMonthsInYear(target) }, (_, index) =>
            days.getMonthName(target, index),
        );
        // Adar I and Adar II of the Hebrew calendar are Adar, Second Monthbis of the Chinese one is Second Month.
        // The last one of the name: Adar is Adar II, the month of the holidays of Adar in a leap year.
        const common = (monthName: string) => monthName.replace(/\s*(I{1,2}|bis)$/, '');
        let index = names.indexOf(name);
        if (index < 0) {
            index = names.map(common).lastIndexOf(common(name));
        }
        return this.onDay(fields, target, index < 0 ? Math.min(month, names.length - 1) : index);
    }

    private days(): IntlCalendarDays | GregorianDays {
        const id = this.id;
        let days = calendarDays.get(id);
        if (!days) {
            days = Object.hasOwn(GREGORIAN_YEARS, id)
                ? new GregorianDays(GREGORIAN_YEARS[id])
                : new IntlCalendarDays(id);
            calendarDays.set(id, days);
        }
        return days;
    }
}
