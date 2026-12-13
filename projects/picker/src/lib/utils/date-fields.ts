/**
 * A date and time as the calendar and the clock show them, without a time zone.
 * The picker works with these fields: the adapter gives the fields of a date and makes the date of the fields.
 */
export interface NgxDateTimeFields {
    readonly year: number;
    /** From 0 (January) to 11 (December) */
    readonly month: number;
    /** The day of the month, from 1 */
    readonly date: number;
    readonly hours: number;
    readonly minutes: number;
    readonly seconds: number;
}

/** The fields in their order, from the largest */
const FIELDS = ['year', 'month', 'date', 'hours', 'minutes', 'seconds'] as const;

export const MILLISECONDS_IN_DAY = 86_400_000;

export function createFields(
    year: number,
    month: number,
    date: number,
    hours = 0,
    minutes = 0,
    seconds = 0,
): NgxDateTimeFields {
    return { year, month, date, hours, minutes, seconds };
}

/**
 * The time in milliseconds of the date and time on the clock of UTC, where no summer time skips or repeats an hour:
 * a formatter of Intl in UTC writes the date and time of it. A field past its end carries over: 24:00 is 00:00
 * of the next day.
 */
export function toUtcTime({
    year,
    month,
    date,
    hours,
    minutes,
    seconds,
}: NgxDateTimeFields): number {
    // Not Date.UTC(): it reads a year from 0 to 99 as one of the 1900s
    const time = new Date(0);
    time.setUTCFullYear(year, month, date);
    time.setUTCHours(hours, minutes, seconds, 0);
    return time.getTime();
}

/** The number of the days in the month, the month is 0-based */
export function getDaysInMonth(year: number, month: number): number {
    // The day 0 of the next month is the last day of the month
    return new Date(toUtcTime(createFields(year, month + 1, 0))).getUTCDate();
}

function fromTime(milliseconds: number): NgxDateTimeFields {
    const time = new Date(milliseconds);
    return createFields(
        time.getUTCFullYear(),
        time.getUTCMonth(),
        time.getUTCDate(),
        time.getUTCHours(),
        time.getUTCMinutes(),
        time.getUTCSeconds(),
    );
}

/** 1 if the first date and time is after the second, -1 if it is before, 0 if they are the same */
export function compareFields(first: NgxDateTimeFields, second: NgxDateTimeFields): number {
    for (const field of FIELDS) {
        if (first[field] !== second[field]) {
            return first[field] > second[field] ? 1 : -1;
        }
    }
    return 0;
}

/** Whether the two are the same date and time, or both are null */
export function isSameFields(
    first: NgxDateTimeFields | null,
    second: NgxDateTimeFields | null,
): boolean {
    return first === null || second === null
        ? first === second
        : compareFields(first, second) === 0;
}

/** Whether the two are on the same day, false when one of them is null */
export function isSameDay(
    first: NgxDateTimeFields | null,
    second: NgxDateTimeFields | null,
): boolean {
    return (
        first !== null &&
        second !== null &&
        first.year === second.year &&
        first.month === second.month &&
        first.date === second.date
    );
}

/** The day of the date at 00:00:00 */
export function startOfDay(fields: NgxDateTimeFields): NgxDateTimeFields {
    return createFields(fields.year, fields.month, fields.date);
}

/** The last second of the day of the date */
export function endOfDay(fields: NgxDateTimeFields): NgxDateTimeFields {
    return createFields(fields.year, fields.month, fields.date, 23, 59, 59);
}

/** The day of the first date with the time of the second one */
export function withTimeOf(day: NgxDateTimeFields, time: NgxDateTimeFields): NgxDateTimeFields {
    return createFields(day.year, day.month, day.date, time.hours, time.minutes, time.seconds);
}

/** The day of the week: 0 is Sunday, 6 is Saturday */
export function getDayOfWeek(fields: NgxDateTimeFields): number {
    return new Date(toUtcTime(startOfDay(fields))).getUTCDay();
}

/** The days from the second date to the first one, by the calendar: the times of the dates do not count */
export function differenceInDays(first: NgxDateTimeFields, second: NgxDateTimeFields): number {
    return Math.round(
        (toUtcTime(startOfDay(first)) - toUtcTime(startOfDay(second))) / MILLISECONDS_IN_DAY,
    );
}

/** The seconds on the clock from the second date and time to the first one */
export function differenceInSeconds(first: NgxDateTimeFields, second: NgxDateTimeFields): number {
    return (toUtcTime(first) - toUtcTime(second)) / 1000;
}

export function addDays(fields: NgxDateTimeFields, amount: number): NgxDateTimeFields {
    return fromTime(toUtcTime(fields) + amount * MILLISECONDS_IN_DAY);
}

/** The date and time after the seconds on the clock: 23:59:59 and a second is 00:00:00 of the next day */
export function addSeconds(fields: NgxDateTimeFields, amount: number): NgxDateTimeFields {
    return fromTime(toUtcTime(fields) + amount * 1000);
}

/** The same day of another month, the last day of the month when it is shorter: January 31 and a month is February 28 */
export function addMonths(fields: NgxDateTimeFields, amount: number): NgxDateTimeFields {
    const months = fields.year * 12 + fields.month + amount;
    const year = Math.floor(months / 12);
    const month = months - year * 12;
    return { ...fields, year, month, date: Math.min(fields.date, getDaysInMonth(year, month)) };
}

export function addYears(fields: NgxDateTimeFields, amount: number): NgxDateTimeFields {
    return addMonths(fields, amount * 12);
}

/** The date and time, or the min or the max when it is past them */
export function clampFields(
    fields: NgxDateTimeFields,
    min: NgxDateTimeFields | null,
    max: NgxDateTimeFields | null,
): NgxDateTimeFields {
    if (min !== null && compareFields(fields, min) < 0) {
        return min;
    }
    if (max !== null && compareFields(fields, max) > 0) {
        return max;
    }
    return fields;
}

/** Whether the fields make a date and time: February 31 and 24:00 do not */
export function isRealDate({
    year,
    month,
    date,
    hours,
    minutes,
    seconds,
}: NgxDateTimeFields): boolean {
    return (
        [year, month, date, hours, minutes, seconds].every(Number.isInteger) &&
        month >= 0 &&
        month <= 11 &&
        date >= 1 &&
        date <= getDaysInMonth(year, month) &&
        hours >= 0 &&
        hours <= 23 &&
        minutes >= 0 &&
        minutes <= 59 &&
        seconds >= 0 &&
        seconds <= 59
    );
}

/**
 * The date and time of the fields that are known, typed in a format. The rule for the other fields:
 * - a field smaller than the known ones starts its period: the month is January, the day is 1,
 *   the time is 00:00:00. A month, typed as 9/2026 or picked with yearOnly, is September 1, 00:00;
 * - a field larger than the known ones comes from the base date: the date of a typed time,
 *   the year of a day and month.
 * The fields may make no date (February 31), see isRealDate.
 */
export function completeFields(
    known: Partial<NgxDateTimeFields>,
    base: NgxDateTimeFields,
): NgxDateTimeFields {
    // The place of the smallest known field: the fields before it are larger
    const smallest = FIELDS.reduce(
        (last, field, index) => (known[field] === undefined ? last : index),
        0,
    );
    const start = createFields(base.year, 0, 1);
    const [year, month, date, hours, minutes, seconds] = FIELDS.map(
        (field, index) => known[field] ?? (index < smallest ? base[field] : start[field]),
    );
    return createFields(year, month, date, hours, minutes, seconds);
}

/** The date and time in ISO 8601, as the clock shows them: 2026-02-13T09:05:00 */
export function toIsoString({
    year,
    month,
    date,
    hours,
    minutes,
    seconds,
}: NgxDateTimeFields): string {
    const pad = (value: number, length = 2) => String(Math.abs(value)).padStart(length, '0');
    // A year out of 0000–9999 has a sign and 6 digits
    const yearText =
        year >= 0 && year <= 9999 ? pad(year, 4) : (year < 0 ? '-' : '+') + pad(year, 6);
    return `${yearText}-${pad(month + 1)}-${pad(date)}T${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}
