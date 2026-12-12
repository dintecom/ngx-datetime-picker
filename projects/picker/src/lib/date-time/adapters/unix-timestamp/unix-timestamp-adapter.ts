import { Injectable } from '@angular/core';
import { NgxDateTimeFields } from '../../../utils/date-fields';
import { IntlDateTimeAdapter } from '../intl-date-time-adapter';
import { fromLocalFields, toLocalFields } from '../native-date/native-date-adapter';

/**
 * The adapter of the Unix timestamps in milliseconds, in the local time zone.
 * A timestamp is the time of a native `Date`.
 */
@Injectable()
export class UnixTimestampAdapter extends IntlDateTimeAdapter<number> {
    toFields(date: number): NgxDateTimeFields {
        return toLocalFields(new Date(date));
    }

    fromFields(fields: NgxDateTimeFields, previous?: number | null): number {
        return fromLocalFields(
            fields,
            typeof previous === 'number' ? new Date(previous) : null,
        ).getTime();
    }

    now(): number {
        return Date.now();
    }

    /** A number that a `Date` can have as its time: 0 is a date, January 1, 1970 */
    deserialize(value: unknown): number | null {
        return typeof value === 'number' && !isNaN(new Date(value).getTime()) ? value : null;
    }
}
