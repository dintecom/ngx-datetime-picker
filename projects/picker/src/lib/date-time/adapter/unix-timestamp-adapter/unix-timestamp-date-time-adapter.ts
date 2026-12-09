import { inject, Injectable } from '@angular/core';
import { DateTimeAdapter, OWL_DATE_TIME_LOCALE } from '../date-time-adapter';
import { NativeDateTimeAdapter } from '../native-date-time-adapter';

/**
 * The adapter of the Unix timestamps in milliseconds.
 * A timestamp is the time of a native `Date`, so the adapter works through the native one.
 */
@Injectable()
export class UnixTimestampDateTimeAdapter extends DateTimeAdapter<number> {
    private readonly dates = new NativeDateTimeAdapter();

    constructor() {
        super();
        this.setLocale(inject(OWL_DATE_TIME_LOCALE));
    }

    override setLocale(locale: string): void {
        this.dates.setLocale(locale);
        super.setLocale(locale);
    }

    getYear(date: number): number {
        return new Date(date).getFullYear();
    }

    getMonth(date: number): number {
        return new Date(date).getMonth();
    }

    getDay(date: number): number {
        return new Date(date).getDay();
    }

    getDate(date: number): number {
        return new Date(date).getDate();
    }

    getHours(date: number): number {
        return new Date(date).getHours();
    }

    getMinutes(date: number): number {
        return new Date(date).getMinutes();
    }

    getSeconds(date: number): number {
        return new Date(date).getSeconds();
    }

    getTime(date: number): number {
        return date;
    }

    getNumDaysInMonth(date: number): number {
        return this.dates.getNumDaysInMonth(new Date(date));
    }

    differenceInCalendarDays(dateLeft: number, dateRight: number): number | null {
        return this.isValid(dateLeft) && this.isValid(dateRight)
            ? this.dates.differenceInCalendarDays(new Date(dateLeft), new Date(dateRight))
            : null;
    }

    getYearName(date: number): string {
        return this.dates.getYearName(new Date(date));
    }

    getMonthNames(style: 'long' | 'short' | 'narrow'): string[] {
        return this.dates.getMonthNames(style);
    }

    getDayOfWeekNames(style: 'long' | 'short' | 'narrow'): string[] {
        return this.dates.getDayOfWeekNames(style);
    }

    getDateNames(): string[] {
        return this.dates.getDateNames();
    }

    toIso8601(date: number): string {
        return new Date(date).toISOString();
    }

    isEqual(dateLeft: number | null, dateRight: number | null): boolean {
        return dateLeft !== null && this.isValid(dateLeft) && dateLeft === dateRight;
    }

    isSameDay(dateLeft: number | null, dateRight: number | null): boolean {
        return (
            dateLeft !== null &&
            dateRight !== null &&
            this.isValid(dateLeft) &&
            this.isValid(dateRight) &&
            this.dates.isSameDay(new Date(dateLeft), new Date(dateRight))
        );
    }

    isValid(date: number): boolean {
        return typeof date === 'number' && !isNaN(date);
    }

    invalid(): number {
        return NaN;
    }

    isDateInstance(obj: unknown): boolean {
        return typeof obj === 'number';
    }

    addCalendarYears(date: number, amount: number): number {
        return this.dates.addCalendarYears(new Date(date), amount).getTime();
    }

    addCalendarMonths(date: number, amount: number): number {
        return this.dates.addCalendarMonths(new Date(date), amount).getTime();
    }

    addCalendarDays(date: number, amount: number): number {
        return this.dates.addCalendarDays(new Date(date), amount).getTime();
    }

    setHours(date: number, amount: number): number {
        return new Date(date).setHours(amount);
    }

    setMinutes(date: number, amount: number): number {
        return new Date(date).setMinutes(amount);
    }

    setSeconds(date: number, amount: number): number {
        return new Date(date).setSeconds(amount);
    }

    override addSeconds(date: number, amount: number): number {
        return date + amount * 1000;
    }

    createDate(year: number, month: number, date: number, hours = 0, minutes = 0, seconds = 0): number {
        return this.dates.createDate(year, month, date, hours, minutes, seconds).getTime();
    }

    clone(date: number): number {
        return date;
    }

    now(): number {
        return Date.now();
    }

    format(date: number, displayFormat: Intl.DateTimeFormatOptions): string {
        if (!this.isValid(date)) {
            throw Error('UnixTimestampDateTimeAdapter: Cannot format invalid date.');
        }
        return this.dates.format(new Date(date), displayFormat);
    }

    /** The native `Date` cannot parse by a format or a locale: the parse format is not used */
    parse(value: unknown, _parseFormat?: unknown): number | null {
        if (typeof value === 'number') {
            return value;
        }
        return value ? Date.parse(value as string) : null;
    }

    override parseStrict(
        value: string,
        displayFormat: Intl.DateTimeFormatOptions,
        base: number | null = null
    ): number | null {
        const result = this.dates.parseStrict(
            value,
            displayFormat,
            base !== null && this.isValid(base) ? new Date(base) : null
        );
        return result === null ? null : result.getTime();
    }
}
