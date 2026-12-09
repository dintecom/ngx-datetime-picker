import { inject, InjectionToken, LOCALE_ID } from '@angular/core';
import { Observable, Subject } from 'rxjs';

/** The locale of the dates of the picker, the LOCALE_ID of the application by default. */
export const OWL_DATE_TIME_LOCALE = new InjectionToken<string>('OWL_DATE_TIME_LOCALE', {
    providedIn: 'root',
    factory: () => inject(LOCALE_ID)
});

/**
 * The fields of a date that are known: typed in a format, or picked in a view of the calendar.
 * They are the parameters of createDate, the month is 0-based.
 */
export interface OwlDateTimeFields {
    year?: number;
    month?: number;
    date?: number;
    hours?: number;
    minutes?: number;
    seconds?: number;
}

/**
 * Adapts a date implementation to the picker: `T` is the type of a date.
 * The picker reads and builds its dates through the adapter only.
 */
export abstract class DateTimeAdapter<T> {
    /** The locale to use for all dates. */
    protected locale = '';

    private readonly _localeChanges = new Subject<string>();

    /** A stream that emits when the locale changes. */
    readonly localeChanges: Observable<string> = this._localeChanges.asObservable();

    /** Get the year of the given date */
    abstract getYear(date: T): number;

    /**
     * Get the month of the given date
     * 0 -- January
     * 11 -- December
     */
    abstract getMonth(date: T): number;

    /**
     * Get the day of the week of the given date
     * 0 -- Sunday
     * 6 -- Saturday
     */
    abstract getDay(date: T): number;

    /** Get the day num of the given date */
    abstract getDate(date: T): number;

    /** Get the hours of the given date */
    abstract getHours(date: T): number;

    /** Get the minutes of the given date */
    abstract getMinutes(date: T): number;

    /** Get the seconds of the given date */
    abstract getSeconds(date: T): number;

    /** Get the milliseconds timestamp of the given date */
    abstract getTime(date: T): number;

    /** Gets the number of days in the month of the given date. */
    abstract getNumDaysInMonth(date: T): number;

    /**
     * Get the number of calendar days between the given dates.
     * If dateLeft is before dateRight, it would return positive value
     * If dateLeft is after dateRight, it would return negative value
     * Null when either date is invalid
     */
    abstract differenceInCalendarDays(dateLeft: T, dateRight: T): number | null;

    /** Gets the name for the year of the given date. */
    abstract getYearName(date: T): string;

    /** Get a list of month names */
    abstract getMonthNames(style: 'long' | 'short' | 'narrow'): string[];

    /** Get a list of week names */
    abstract getDayOfWeekNames(style: 'long' | 'short' | 'narrow'): string[];

    /** The names of the days of the month, from 1 to 31: the month view shows the days by them */
    abstract getDateNames(): string[];

    /** Return a Date object as a string, using the ISO standard */
    abstract toIso8601(date: T): string;

    /** Check if the given dates are equal */
    abstract isEqual(dateLeft: T | null, dateRight: T | null): boolean;

    /** Check if the given dates are the same day */
    abstract isSameDay(dateLeft: T | null, dateRight: T | null): boolean;

    /** Checks whether the given date is valid. */
    abstract isValid(date: T): boolean;

    /** Gets date instance that is not valid. */
    abstract invalid(): T;

    /** Checks whether the given object is considered a date instance by this DateTimeAdapter. */
    abstract isDateInstance(obj: unknown): boolean;

    /** Add the specified number of years to the given date */
    abstract addCalendarYears(date: T, amount: number): T;

    /** Add the specified number of months to the given date */
    abstract addCalendarMonths(date: T, amount: number): T;

    /** Add the specified number of days to the given date */
    abstract addCalendarDays(date: T, amount: number): T;

    /** Set the hours to the given date. */
    abstract setHours(date: T, amount: number): T;

    /** Set the minutes to the given date. */
    abstract setMinutes(date: T, amount: number): T;

    /** Set the seconds to the given date. */
    abstract setSeconds(date: T, amount: number): T;

    /**
     * Adds the seconds to the date as the time that passes: the arrows of the timer step by it,
     * so they step over the hour that the clock skips or repeats when the summer time starts or ends.
     * The default sets the seconds of the date, which does not: the pre-made adapters add the time.
     */
    addSeconds(date: T, amount: number): T {
        return this.setSeconds(date, this.getSeconds(date) + amount);
    }

    /**
     * Creates a date with the given year, month, date, hour, minute and second. Does not allow over/under-flow of the
     * month and date.
     */
    abstract createDate(year: number, month: number, date: number): T;
    abstract createDate(
        year: number,
        month: number,
        date: number,
        hours: number,
        minutes: number,
        seconds: number
    ): T;

    /**
     * Creates the date of the known fields. The one rule for the other fields,
     * for a typed text (parseStrict) as for a month or a year picked in the calendar:
     * - a field smaller than the known ones starts its period: the month is January, the day is 1,
     *   the time is 00:00:00. A month, typed as 9/2026 or picked with yearOnly, is September 1, 00:00;
     * - a field larger than the known ones comes from the base date: the date of a typed time,
     *   the year of a day and month.
     * Throws for the fields that make no date (February 31), as createDate does.
     * @param base The date of the larger fields, today by default
     */
    createDateFromFields(fields: OwlDateTimeFields, base: T = this.now()): T {
        const { year, month, date, hours, minutes, seconds } = fields;
        // The place of the smallest known field: the fields before it are larger
        const smallest = [year, month, date, hours, minutes, seconds].reduce<number>(
            (last, value, index) => (value === undefined ? last : index),
            0
        );
        return this.createDate(
            year ?? this.getYear(base),
            month ?? (smallest > 1 ? this.getMonth(base) : 0),
            date ?? (smallest > 2 ? this.getDate(base) : 1),
            hours ?? (smallest > 3 ? this.getHours(base) : 0),
            minutes ?? (smallest > 4 ? this.getMinutes(base) : 0),
            seconds ?? 0
        );
    }

    /** Clone the given date */
    abstract clone(date: T): T;

    /** Get a new moment */
    abstract now(): T;

    /** Formats a date as a string according to the given format. */
    abstract format(date: T, displayFormat: unknown): string;

    /** Parse a user-provided value to a Date Object */
    abstract parse(value: unknown, parseFormat: unknown): T | null;

    /**
     * Parse the text typed into an input that has strictFormat.
     * The text must be in the display format, the one the picker shows its value in:
     * an invalid date is returned for any other text, and null for an empty one.
     * The fields that the format lacks follow the rule of createDateFromFields: 9/2026 is September 1,
     * a time keeps the date of the base date, or of today.
     * Returns undefined if the adapter has no strict parsing (the default), the input uses parse() then.
     */
    parseStrict(_value: string, _displayFormat: unknown, _base?: T | null): T | null | undefined {
        return undefined;
    }

    /**
     * Compare two given dates
     * 1 if the first date is after the second,
     * -1 if the first date is before the second
     * 0 if dates are equal.
     */
    compare(first: T, second: T): number {
        if (!this.isValid(first) || !this.isValid(second)) {
            throw Error('DateTimeAdapter: Cannot compare invalid dates.');
        }

        // The clones have no milliseconds: the picker works with seconds
        return Math.sign(this.getTime(this.clone(first)) - this.getTime(this.clone(second)));
    }

    /**
     * Attempts to deserialize a value to a valid date object. This is different from parsing in that
     * deserialize should only accept non-ambiguous, locale-independent formats (e.g. a ISO 8601
     * string). The default implementation does not allow any deserialization, it simply checks that
     * the given value is already a valid date object or null. The picker calls this method on all
     * of its inputs that accept dates. It is therefore possible to support passing values from your
     * backend directly to these inputs by overriding this method to also deserialize the format
     * used by your backend.
     */
    deserialize(value: unknown): T | null {
        if (value === null || value === undefined) {
            return null;
        }
        return this.isDateInstance(value) && this.isValid(value as T) ? (value as T) : this.invalid();
    }

    /** Returns the given value if it is a valid date of this adapter, null otherwise. */
    getValidDateOrNull(obj: unknown): T | null {
        return this.isDateInstance(obj) && this.isValid(obj as T) ? (obj as T) : null;
    }

    /** Sets the locale used for all dates. */
    setLocale(locale: string): void {
        this.locale = locale;
        this._localeChanges.next(locale);
    }

    /** Get the locale used for all dates. */
    getLocale(): string {
        return this.locale;
    }

    /** Clamp the given date between min and max dates. */
    clampDate(date: T, min: T | null = null, max: T | null = null): T {
        if (min !== null && this.compare(date, min) < 0) {
            return min;
        }
        if (max !== null && this.compare(date, max) > 0) {
            return max;
        }
        return date;
    }
}

/**
 * Injects the adapter of the dates. Without one, the error tells how to provide it.
 * @docs-private
 */
export function injectDateTimeAdapter<T>(): DateTimeAdapter<T> {
    const adapter = inject<DateTimeAdapter<T>>(DateTimeAdapter, { optional: true });
    if (!adapter) {
        throw Error(
            'OwlDateTimePicker: No provider found for DateTimeAdapter. Add provideOwlNativeDateTime(), ' +
                'provideOwlUnixTimestampDateTime() or a custom adapter to the providers of the application.'
        );
    }
    return adapter;
}
