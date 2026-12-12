import { NgxDateTimeFields, withTimeOf } from '../../utils/date-fields';

/** A day of a calendar: its year, its month from 0 and its day of the month from 1 */
export interface NgxCalendarDate {
    /**
     * The year, one number for all the eras: the years before the epoch of a calendar are 0 and below.
     * The Chinese and the Korean year is the Gregorian one it starts in.
     */
    readonly year: number;
    /** The month of the year from 0, in the order of the year: 13 months in a leap year of the Hebrew calendar */
    readonly month: number;
    /** The day of the month from 1 */
    readonly date: number;
}

/**
 * The calendar that the pickers show: its years, its months and the days of a month.
 * The picker counts the days and the time with NgxDateTimeFields, the days of the Gregorian calendar
 * as ISO 8601 has them, and takes the months and the years from the calendar.
 * The date adapter writes and reads the texts in the calendar, see DateTimeAdapter.supportsCalendar().
 *
 * GregorianCalendar is the default one, IntlCalendar has the calendars of Intl: persian, islamic-umalqura, hebrew…
 */
export abstract class DateTimeCalendar {
    /**
     * The id of the calendar: the one of Intl for its calendars ('gregory', 'persian', 'islamic-umalqura'),
     * any other for a calendar that Intl has not. The adapter writes the texts by it.
     */
    abstract readonly id: string;

    /** The day of the calendar that the date is on */
    abstract toCalendarDate(fields: NgxDateTimeFields): NgxCalendarDate;

    /**
     * The date of the day of the calendar, at 00:00.
     * The day is one of the calendar: a month of the year, a day of the month.
     */
    abstract fromCalendarDate(date: NgxCalendarDate): NgxDateTimeFields;

    abstract getMonthsInYear(year: number): number;

    abstract getDaysInMonth(year: number, month: number): number;

    /**
     * Whether the month view shows the week numbers in the calendar. They are the ones of the Gregorian year:
     * true for a calendar whose year is the Gregorian one, from January 1.
     */
    abstract supportsWeekNumbers(): boolean;

    /** The same day and time in another month: the last day of a shorter month */
    addMonths(fields: NgxDateTimeFields, amount: number): NgxDateTimeFields {
        let { year, month } = this.toCalendarDate(fields);
        month += amount;
        while (month < 0) {
            year--;
            month += this.getMonthsInYear(year);
        }
        while (month >= this.getMonthsInYear(year)) {
            month -= this.getMonthsInYear(year);
            year++;
        }
        return this.onDay(fields, year, month);
    }

    /** The same month, day and time in another year: the last month or day of a shorter year or month */
    addYears(fields: NgxDateTimeFields, amount: number): NgxDateTimeFields {
        const { year, month } = this.toCalendarDate(fields);
        return this.onDay(
            fields,
            year + amount,
            Math.min(month, this.getMonthsInYear(year + amount) - 1),
        );
    }

    /** The first day of the month that the date is in, at 00:00 */
    startOfMonth(fields: NgxDateTimeFields): NgxDateTimeFields {
        const { year, month } = this.toCalendarDate(fields);
        return this.fromCalendarDate({ year, month, date: 1 });
    }

    /** The first day of the year, at 00:00 */
    startOfYear(year: number): NgxDateTimeFields {
        return this.fromCalendarDate({ year, month: 0, date: 1 });
    }

    /** The date in the month of the year with the day of the date, the last day of a shorter month, and its time */
    protected onDay(fields: NgxDateTimeFields, year: number, month: number): NgxDateTimeFields {
        const date = Math.min(this.toCalendarDate(fields).date, this.getDaysInMonth(year, month));
        return withTimeOf(this.fromCalendarDate({ year, month, date }), fields);
    }
}
