import { inject, Injectable } from '@angular/core';
import { DateTimeAdapter, OWL_DATE_TIME_LOCALE } from './date-time-adapter';
import { range } from '../../utils/array-utils';
import { createDate, getNumDaysInMonth, parseIntlFormat } from '../../utils/date-utils';

/**
 * Matches strings that have the form of a valid RFC 3339 string
 * (https://tools.ietf.org/html/rfc3339). Note that the string may not actually be a valid date
 * because the regex will match strings an with out of bounds month, date, etc.
 */
const ISO_8601_REGEX = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|(?:[+-]\d{2}:\d{2}))?)?$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** The format of the name of a year: one object, so that the adapter keeps its formatter */
const YEAR_NAME_FORMAT: Intl.DateTimeFormatOptions = { year: 'numeric' };

const MILLISECONDS_IN_MINUTE = 60_000;
const MILLISECONDS_IN_DAY = 86_400_000;

/** The adapter of the native JavaScript `Date` */
@Injectable()
export class NativeDateTimeAdapter extends DateTimeAdapter<Date> {
    /**
     * The formatters of the current locale by their format.
     * Creating a formatter is costly, and a month view formats the labels of 42 days with the same one.
     */
    private formatters = new WeakMap<Intl.DateTimeFormatOptions, Intl.DateTimeFormat>();

    constructor() {
        super();
        this.setLocale(inject(OWL_DATE_TIME_LOCALE));
    }

    override setLocale(locale: string): void {
        this.formatters = new WeakMap();
        super.setLocale(locale);
    }

    getYear(date: Date): number {
        return date.getFullYear();
    }

    getMonth(date: Date): number {
        return date.getMonth();
    }

    getDay(date: Date): number {
        return date.getDay();
    }

    getDate(date: Date): number {
        return date.getDate();
    }

    getHours(date: Date): number {
        return date.getHours();
    }

    getMinutes(date: Date): number {
        return date.getMinutes();
    }

    getSeconds(date: Date): number {
        return date.getSeconds();
    }

    getTime(date: Date): number {
        return date.getTime();
    }

    getNumDaysInMonth(date: Date): number {
        return getNumDaysInMonth(date);
    }

    differenceInCalendarDays(dateLeft: Date, dateRight: Date): number | null {
        if (!this.isValid(dateLeft) || !this.isValid(dateRight)) {
            return null;
        }

        // The days are counted in the local time zone, whatever its offset is on each of them
        const startOfDay = (date: Date) => {
            const start = this.createDate(this.getYear(date), this.getMonth(date), this.getDate(date));
            return start.getTime() - start.getTimezoneOffset() * MILLISECONDS_IN_MINUTE;
        };
        return Math.round((startOfDay(dateLeft) - startOfDay(dateRight)) / MILLISECONDS_IN_DAY);
    }

    getYearName(date: Date): string {
        return this.formatWith(this.getFormatter(YEAR_NAME_FORMAT), date);
    }

    getMonthNames(style: 'long' | 'short' | 'narrow'): string[] {
        const formatter = this.createFormatter({ month: style });
        return range(12, i => this.formatWith(formatter, new Date(2017, i, 1)));
    }

    getDayOfWeekNames(style: 'long' | 'short' | 'narrow'): string[] {
        const formatter = this.createFormatter({ weekday: style });
        return range(7, i => this.formatWith(formatter, new Date(2017, 0, i + 1)));
    }

    /**
     * The days of the month in the digits of the locale: ١٣ in ar-EG.
     * The day alone, without the 日 that Intl writes after it in ja and zh.
     */
    getDateNames(): string[] {
        const formatter = this.createFormatter({ day: 'numeric' });
        return range(31, i =>
            formatter.formatToParts(new Date(Date.UTC(2017, 0, i + 1))).find(part => part.type === 'day')?.value ??
            String(i + 1)
        );
    }

    toIso8601(date: Date): string {
        return date.toISOString();
    }

    isEqual(dateLeft: Date | null, dateRight: Date | null): boolean {
        return !!dateLeft && !!dateRight && this.isValid(dateLeft) && this.isValid(dateRight) &&
            dateLeft.getTime() === dateRight.getTime();
    }

    isSameDay(dateLeft: Date | null, dateRight: Date | null): boolean {
        return (
            !!dateLeft &&
            !!dateRight &&
            this.isValid(dateLeft) &&
            this.isValid(dateRight) &&
            dateLeft.getFullYear() === dateRight.getFullYear() &&
            dateLeft.getMonth() === dateRight.getMonth() &&
            dateLeft.getDate() === dateRight.getDate()
        );
    }

    isValid(date: Date): boolean {
        return !!date && !isNaN(date.getTime());
    }

    invalid(): Date {
        return new Date(NaN);
    }

    isDateInstance(obj: unknown): boolean {
        return obj instanceof Date;
    }

    addCalendarYears(date: Date, amount: number): Date {
        return this.addCalendarMonths(date, amount * 12);
    }

    addCalendarMonths(date: Date, amount: number): Date {
        const result = this.clone(date);
        const desiredMonth = result.getMonth() + Number(amount);
        const dateWithDesiredMonth = new Date(0);
        dateWithDesiredMonth.setFullYear(result.getFullYear(), desiredMonth, 1);
        dateWithDesiredMonth.setHours(0, 0, 0, 0);

        // The last day of the new month, if it is shorter than the day of the given date
        const daysInMonth = this.getNumDaysInMonth(dateWithDesiredMonth);
        result.setMonth(desiredMonth, Math.min(daysInMonth, result.getDate()));
        return result;
    }

    addCalendarDays(date: Date, amount: number): Date {
        const result = this.clone(date);
        result.setDate(result.getDate() + Number(amount));
        return result;
    }

    setHours(date: Date, amount: number): Date {
        const result = this.clone(date);
        result.setHours(amount);
        return result;
    }

    setMinutes(date: Date, amount: number): Date {
        const result = this.clone(date);
        result.setMinutes(amount);
        return result;
    }

    setSeconds(date: Date, amount: number): Date {
        const result = this.clone(date);
        result.setSeconds(amount);
        return result;
    }

    override addSeconds(date: Date, amount: number): Date {
        const result = this.clone(date);
        result.setTime(result.getTime() + amount * 1000);
        return result;
    }

    createDate(year: number, month: number, date: number, hours = 0, minutes = 0, seconds = 0): Date {
        return createDate(year, month, date, hours, minutes, seconds);
    }

    /** A copy of the date without its milliseconds: the picker works with seconds */
    clone(date: Date): Date {
        return this.createDate(
            this.getYear(date),
            this.getMonth(date),
            this.getDate(date),
            this.getHours(date),
            this.getMinutes(date),
            this.getSeconds(date)
        );
    }

    now(): Date {
        return new Date();
    }

    format(date: Date, displayFormat: Intl.DateTimeFormatOptions): string {
        if (!this.isValid(date)) {
            throw Error('NativeDateTimeAdapter: Cannot format invalid date.');
        }
        return this.formatWith(this.getFormatter(displayFormat), date);
    }

    /** The native `Date` cannot parse by a format or a locale: the parse format is not used */
    parse(value: unknown, _parseFormat?: unknown): Date | null {
        if (typeof value === 'number') {
            return new Date(value);
        }
        return value ? new Date(Date.parse(value as string)) : null;
    }

    override parseStrict(
        value: string,
        displayFormat: Intl.DateTimeFormatOptions,
        base: Date | null = null
    ): Date | null {
        if (!value) {
            return null;
        }
        const from = base !== null && this.isValid(base) ? base : this.now();
        const fields = parseIntlFormat(value, this.getFormatter(displayFormat), this.getYear(from));
        try {
            return fields ? this.createDateFromFields(fields, from) : this.invalid();
        } catch {
            // The fields make no real date: 31.02.2026
            return this.invalid();
        }
    }

    /**
     * Returns the given value if given a valid Date or null. Deserializes valid ISO 8601 strings
     * (https://www.ietf.org/rfc/rfc3339.txt) into valid Dates and empty string into null. Returns an
     * invalid date for all other values.
     * A date without a time is the local midnight, as a time without an offset is the local time:
     * 2026-01-05 is January 5 in any time zone.
     */
    override deserialize(value: unknown): Date | null {
        if (typeof value === 'string') {
            if (!value) {
                return null;
            }
            // The `Date` constructor accepts formats other than ISO 8601, so we need to make sure the
            // string is the right format first.
            if (ISO_8601_REGEX.test(value)) {
                // The `Date` constructor reads a date without a time as the midnight in UTC
                const date = new Date(ISO_DATE_REGEX.test(value) ? `${value}T00:00:00` : value);
                if (this.isValid(date)) {
                    return date;
                }
            }
        }
        return super.deserialize(value);
    }

    /**
     * The formatter of a display format, the only one for it:
     * format() writes the text with it, and parseStrict() reads the text by it.
     */
    private getFormatter(displayFormat: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
        if (!displayFormat || typeof displayFormat !== 'object') {
            // Not a key for the cache, Intl tells what is wrong with the format
            return this.createFormatter(displayFormat);
        }

        let formatter = this.formatters.get(displayFormat);
        if (!formatter) {
            formatter = this.createFormatter(displayFormat);
            this.formatters.set(displayFormat, formatter);
        }
        return formatter;
    }

    /**
     * A formatter in UTC: formatWith() gives it the local date and time as the UTC ones.
     * In the Gregorian calendar, the one of the calendar of the picker, with the names and the digits of the locale:
     * fa and th have the Persian and the Buddhist calendars by default, `۲۰۲۶/۲/۱۳` in fa.
     */
    private createFormatter(displayFormat: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
        return new Intl.DateTimeFormat(this.getLocale(), { ...displayFormat, calendar: 'gregory', timeZone: 'utc' });
    }

    /**
     * Formats the local date and time with a formatter in UTC.
     * The formatter would apply the current rules of the time zone to any year, and they change
     * over the years: a date with the local date and time as its UTC ones has no such rules to apply.
     * The directionality characters that some locales add are removed: they are not typed
     * and interfere with parsing.
     */
    private formatWith(formatter: Intl.DateTimeFormat, date: Date): string {
        const utc = new Date();
        utc.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
        utc.setUTCHours(date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds());
        return formatter.format(utc).replace(/[‎‏]/g, '');
    }
}
