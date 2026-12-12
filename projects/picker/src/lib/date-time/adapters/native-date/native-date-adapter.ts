import { Injectable } from '@angular/core';
import { createFields, isRealDate, NgxDateTimeFields } from '../../../utils/date-fields';
import { IntlDateTimeAdapter } from '../intl-date-time-adapter';

/**
 * Matches strings that have the form of a valid RFC 3339 string
 * (https://tools.ietf.org/html/rfc3339). Note that the string may not actually be a valid date
 * because the regex will match strings an with out of bounds month, date, etc.
 */
const ISO_8601_REGEX =
    /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|(?:[+-]\d{2}:\d{2}))?)?$/;

const MILLISECONDS_IN_MINUTE = 60_000;

/**
 * The date and time of a native `Date` on the clock of the local time zone.
 * @docs-private
 */
export function toLocalFields(date: Date): NgxDateTimeFields {
    return createFields(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        date.getHours(),
        date.getMinutes(),
        date.getSeconds(),
    );
}

/**
 * The native `Date` of the date and time on the clock of the local time zone.
 * A time that the clock shows twice when the summer time ends is the one with the offset of the previous date,
 * the first one without it.
 * @docs-private
 */
export function fromLocalFields(fields: NgxDateTimeFields, previous?: Date | null): Date {
    const date = new Date(
        fields.year,
        fields.month,
        fields.date,
        fields.hours,
        fields.minutes,
        fields.seconds,
    );
    // The Date constructor reads a year from 0 to 99 as one of the 1900s
    if (fields.year >= 0 && fields.year < 100) {
        date.setFullYear(date.getFullYear() - 1900);
    }

    if (previous && !isNaN(previous.getTime())) {
        const offset = previous.getTimezoneOffset();
        const sameOffset = new Date(
            date.getTime() + (offset - date.getTimezoneOffset()) * MILLISECONDS_IN_MINUTE,
        );
        if (sameOffset.getTimezoneOffset() === offset) {
            return sameOffset;
        }
    }
    return date;
}

/** The adapter of the native JavaScript `Date`, in the local time zone */
@Injectable()
export class NativeDateAdapter extends IntlDateTimeAdapter<Date> {
    toFields(date: Date): NgxDateTimeFields {
        return toLocalFields(date);
    }

    fromFields(fields: NgxDateTimeFields, previous?: Date | null): Date {
        return fromLocalFields(fields, previous);
    }

    now(): Date {
        return new Date();
    }

    /**
     * A valid Date, or the Date of an ISO 8601 string (https://www.ietf.org/rfc/rfc3339.txt). Null for all other values.
     * A date without a time is the local midnight, as a time without an offset is the local time:
     * 2026-01-05 is January 5 in any time zone. A string of a date or a time that does not exist gives null: 2026-02-31.
     */
    deserialize(value: unknown): Date | null {
        // The `Date` constructor accepts formats other than ISO 8601, so the string is checked first
        const match = typeof value === 'string' ? ISO_8601_REGEX.exec(value) : null;
        if (match) {
            const [year, month, date, hours, minutes, seconds] = match
                .slice(1)
                .map(part => Number(part ?? 0));
            // The `Date` constructor reads February 31 as March 3, and 24:00 as the next day
            if (!isRealDate(createFields(year, month - 1, date, hours, minutes, seconds))) {
                return null;
            }
            // And a date without a time as the midnight in UTC
            value = new Date(match[4] === undefined ? `${value}T00:00:00` : (value as string));
        }
        return value instanceof Date && !isNaN(value.getTime()) ? value : null;
    }
}
