import { inject, InjectionToken, LOCALE_ID } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { NgxDateTimeFields } from '../../utils/date-fields';
import type { DateTimeCalendar } from '../calendars/date-time-calendar';

/** The locale of the dates of the picker, the LOCALE_ID of the application by default. */
export const NGX_DATE_TIME_LOCALE = new InjectionToken<string>('NGX_DATE_TIME_LOCALE', {
    providedIn: 'root',
    factory: () => inject(LOCALE_ID),
});

/** The time that the timer of a picker shows, for the format of its input: see DateTimeAdapter.getTimerFormat() */
export interface NgxTimerFormat {
    /** Whether the timer shows the seconds */
    seconds: boolean;
    /** The clock of the timer: true for the 12-hour one, false for the 24-hour one, null for the one of the locale */
    hour12: boolean | null;
}

/**
 * Adapts a date implementation to the picker: `T` is the type of a date.
 * The picker works with the date and time on the clock (NgxDateTimeFields), in the Gregorian calendar,
 * and counts with them itself. All that a date of the date library is and does is in the adapter:
 * it gives the fields of a date and makes a date of the fields, in the time zone it works in.
 * It writes and reads the texts of the dates and gives the names of the calendar too, in its locale and its formats.
 * IntlDateTimeAdapter does that with Intl: an adapter that extends it has only the dates to adapt.
 * An adapter is created by the injector: it takes the locale from NGX_DATE_TIME_LOCALE.
 */
export abstract class DateTimeAdapter<T> {
    /** The locale to use for all dates. */
    protected locale = inject(NGX_DATE_TIME_LOCALE);

    private readonly _localeChanges = new Subject<string>();

    /** A stream that emits when the locale changes. */
    readonly localeChanges: Observable<string> = this._localeChanges.asObservable();

    /** The date and time of the date on the clock, in the time zone the adapter works in */
    abstract toFields(date: T): NgxDateTimeFields;

    /**
     * The date of the date and time on the clock, in the time zone the adapter works in.
     * A time that the clock skips when the summer time starts gives a date next to it, as the date library does.
     * @param previous The date that the user changes, when there is one. It has what the fields lack:
     * the adapter may keep its offset for a time that the clock shows twice when the summer time ends.
     */
    abstract fromFields(fields: NgxDateTimeFields, previous?: T | null): T;

    /** The current moment */
    abstract now(): T;

    /**
     * The date of a value given to an input of the picker: a value, min, max, startAt.
     * A valid date of the date library is the date. The adapter may read what the backend sends as well:
     * only texts that are not ambiguous and do not depend on the locale, as ISO 8601.
     * Returns null for anything else, an invalid date of the date library too.
     */
    abstract deserialize(value: unknown): T | null;

    /** Sets the locale used for all dates. */
    setLocale(locale: string): void {
        this.locale = locale;
        this._localeChanges.next(locale);
    }

    /** Get the locale used for all dates. */
    getLocale(): string {
        return this.locale;
    }

    /**
     * The date and time as text in the display format
     * @param calendar The calendar of the picker, see supportsCalendar(). The Gregorian one when not given.
     */
    abstract format(
        date: NgxDateTimeFields,
        displayFormat: unknown,
        calendar?: DateTimeCalendar,
    ): string;

    /**
     * Reads the text typed into an input. The text must be in the display format, the one the picker shows
     * its value in: null is returned for any other text, and for the fields that make no date (31.02.2026).
     * A field that the format lacks and that is smaller than the typed ones starts its period:
     * 9/2026 is September 1, 00:00. A larger one comes from the base: a typed time keeps the date of the base.
     * @param base The date and time the text replaces, or the current ones
     * @param calendar The calendar of the picker, the text is in it. The Gregorian one when not given.
     */
    abstract parse(
        text: string,
        displayFormat: unknown,
        base: NgxDateTimeFields,
        calendar?: DateTimeCalendar,
    ): NgxDateTimeFields | null;

    /**
     * The first and the last year that the display format writes and parse() reads back, null when it takes
     * any year. The picker gives no date out of them, min and max only narrow them: a date that the input
     * cannot show and read is no value of it.
     * @param calendar The calendar of the picker: the years are the ones of the calendar
     */
    abstract getYearRange(
        displayFormat: unknown,
        calendar?: DateTimeCalendar,
    ): [number, number] | null;

    /**
     * The name of the year: 2026, 2026年 in ja
     * @param calendar The calendar of the picker: the year is one of the calendar
     */
    abstract getYearName(year: number, calendar?: DateTimeCalendar): string;

    /**
     * The names of the months of the year, from the first one: calendar.getMonthsInYear(year) of them,
     * the 12 Gregorian ones without a calendar
     * @param year The year of the calendar: a year of the Hebrew calendar has 12 or 13 months
     * @param calendar The calendar of the picker
     */
    abstract getMonthNames(
        style: 'long' | 'short' | 'narrow',
        year?: number,
        calendar?: DateTimeCalendar,
    ): string[];

    /** The names of the days of the week, from Sunday */
    abstract getDayOfWeekNames(style: 'long' | 'short' | 'narrow'): string[];

    /** The names of the days of the month, from 1 to 31: the month view shows the days by them */
    abstract getDateNames(): string[];

    /**
     * Whether the adapter writes and reads the texts in the calendar: the Gregorian one by default;
     * in another one, the Gregorian texts. The pickers warn in the development mode about a calendar
     * that their adapter does not support.
     */
    supportsCalendar(calendar: DateTimeCalendar): boolean {
        return calendar.id === 'gregory';
    }

    /**
     * The display format of an input whose picker has a timer: with the seconds when the timer shows them,
     * and with the clock of the timer unless the format has its own one. The format as it is by default.
     */
    getTimerFormat(displayFormat: unknown, _timer: NgxTimerFormat): unknown {
        return displayFormat;
    }

    /**
     * The clock of the display format: true for the 12-hour one, false for the 24-hour one,
     * null for a format without a clock of its own. The timer follows it when hour12Timer is not set. Null by default.
     */
    getFormatHour12(_displayFormat: unknown): boolean | null {
        return null;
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
            'NgxDateTimePicker: No provider found for DateTimeAdapter. Add provideNgxNativeDateAdapter(), ' +
                'provideNgxUnixTimestampAdapter(), provideNgxIsoStringAdapter() or a custom adapter to the providers of the application.',
        );
    }
    return adapter;
}
