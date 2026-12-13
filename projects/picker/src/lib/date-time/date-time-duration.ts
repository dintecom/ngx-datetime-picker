import {
    addDays,
    addSeconds,
    compareFields,
    endOfDay,
    NgxDateTimeFields,
    startOfDay,
} from '../utils/date-fields';
import { DateTimeCalendar } from './calendars/date-time-calendar';

/**
 * A length of time on the calendar and the clock, as the longest range of maxRange: 3 days and 12 hours.
 * The years and the months are the ones of the calendar of the picker.
 */
export interface NgxDateTimeDuration {
    years?: number;
    months?: number;
    days?: number;
    hours?: number;
    minutes?: number;
    seconds?: number;
}

/** What the picker shows of a date and time: a range is measured in it */
export interface NgxDurationPrecision {
    /**
     * The picker shows no time: the range is a number of whole days, the day of the 'to' is one of them.
     * The time of the duration does not count
     */
    dayOnly: boolean;
    /** The picker shows the seconds */
    seconds: boolean;
}

/** A part of a duration: a missing one and one that is not a positive number are 0 */
function part(amount: number | undefined): number {
    return typeof amount === 'number' && amount > 0 ? amount : 0;
}

/**
 * The date and time the duration after the given one, or before it with sign -1: the years and the months
 * of the calendar first, then the days, then the time. The other way round before it.
 * January 31 and a month is the last day of February.
 */
function addDuration(
    calendar: DateTimeCalendar,
    fields: NgxDateTimeFields,
    duration: NgxDateTimeDuration,
    precision: NgxDurationPrecision,
    sign: 1 | -1 = 1,
): NgxDateTimeFields {
    const years = part(duration.years) * sign;
    const months = part(duration.months) * sign;
    const days = part(duration.days) * sign;
    const seconds = precision.dayOnly
        ? 0
        : (part(duration.hours) * 3600 + part(duration.minutes) * 60 + part(duration.seconds)) *
          sign;

    const onCalendar = (date: NgxDateTimeFields): NgxDateTimeFields => {
        const inYear = years ? calendar.addYears(date, years) : date;
        return months ? calendar.addMonths(inYear, months) : inYear;
    };
    const onClock = (date: NgxDateTimeFields): NgxDateTimeFields => {
        const onDay = days ? addDays(date, days) : date;
        return seconds ? addSeconds(onDay, seconds) : onDay;
    };
    return sign === 1 ? onClock(onCalendar(fields)) : onCalendar(onClock(fields));
}

/**
 * The last 'to' of a range of the duration that starts at the given 'from'.
 * In days, it is the end of the last day of the duration: a range of 7 days from March 1 ends on March 7,
 * a range of less than a day on the day of the 'from'. Without the seconds, the end of the last minute.
 * @docs-private
 */
export function latestRangeEnd(
    calendar: DateTimeCalendar,
    from: NgxDateTimeFields,
    duration: NgxDateTimeDuration,
    precision: NgxDurationPrecision,
): NgxDateTimeFields {
    if (precision.dayOnly) {
        const day = startOfDay(from);
        const next = addDuration(calendar, day, duration, precision);
        return endOfDay(compareFields(next, day) > 0 ? addDays(next, -1) : day);
    }
    const start = precision.seconds ? from : { ...from, seconds: 0 };
    const end = addDuration(calendar, start, duration, precision);
    return precision.seconds ? end : { ...end, seconds: 59 };
}

/**
 * The first 'from' of a range of the duration that ends at the given 'to': the first one whose last 'to'
 * is not before it. The day a shorter month has no day for comes after it: a range of a month to March 28
 * starts on March 1, as the one from February 28 ends on March 27.
 * @docs-private
 */
export function earliestRangeStart(
    calendar: DateTimeCalendar,
    to: NgxDateTimeFields,
    duration: NgxDateTimeDuration,
    precision: NgxDurationPrecision,
): NgxDateTimeFields {
    const fits = (from: NgxDateTimeFields): boolean =>
        compareFields(latestRangeEnd(calendar, from, duration, precision), to) >= 0;

    let start = addDuration(
        calendar,
        precision.dayOnly ? startOfDay(to) : to,
        duration,
        precision,
        -1,
    );
    if (!precision.dayOnly && !precision.seconds) {
        start = { ...start, seconds: 0 };
    }
    // A range from the day of the 'to' itself fits: the loop ends there at the latest
    while (!fits(start)) {
        start = startOfDay(addDays(start, 1));
    }
    if (precision.dayOnly) {
        // The days before it that a shorter month brings to the same last day
        for (let before = addDays(start, -1); fits(before); before = addDays(start, -1)) {
            start = before;
        }
    }
    return start;
}
