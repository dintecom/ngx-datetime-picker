import { effect, inject, Injectable, InjectionToken, untracked } from '@angular/core';
import {
    createFields,
    isRealDate,
    isSameFields,
    MILLISECONDS_IN_DAY,
    NgxDateTimeFields,
    toIsoString,
    toUtcTime,
    withTimeOf,
} from '../../../utils/date-fields';
import { IntlDateTimeAdapter } from '../intl-date-time-adapter';

/** The options of the adapter of the ISO 8601 strings */
export interface NgxIsoStringAdapterOptions {
    /**
     * The string of a new value, one that replaces no string:
     * - 'dateTime': the date and time with the offset of the clock, 2026-12-09T09:36:33-05:00, the default;
     * - 'date': the date, 2026-12-09;
     * - 'time': the time, 09:36:33.
     * The string of a changed value has the form of the one it replaces.
     */
    kind?: 'dateTime' | 'date' | 'time';

    /**
     * The time zone of the clock, its IANA name: America/New_York. The one of the browser by default,
     * and for null or '', also over a time zone of the options above.
     * The picker shows a date and time with an offset on this clock, and a new one has the offset of this clock.
     * The current date and time come from it too. A string without an offset has no time zone: it stays as it is.
     */
    timeZone?: string | null;
}

/** The options of the adapter of the ISO 8601 strings, provideNgxIsoStringAdapter() provides them */
export const NGX_ISO_STRING_ADAPTER_OPTIONS = new InjectionToken<NgxIsoStringAdapterOptions>(
    'NGX_ISO_STRING_ADAPTER_OPTIONS',
);

/**
 * The current options of the adapter: the ngxIsoStringAdapter directive gives the ones of its input,
 * provideNgxIsoStringAdapter() the ones of its level.
 * @docs-private
 */
export const NGX_ISO_STRING_ADAPTER_OPTIONS_SOURCE = new InjectionToken<
    () => NgxIsoStringAdapterOptions
>('NGX_ISO_STRING_ADAPTER_OPTIONS_SOURCE');

/**
 * The forms of the strings:
 * - date: 2026-12-09;
 * - time: 09:36:33;
 * - local: a date and time without an offset, 2026-12-09T09:36:33;
 * - utc: a date and time in UTC, 2026-12-09T14:36:33Z;
 * - offset: a date and time with an offset, 2026-12-09T09:36:33-05:00.
 */
type IsoStringForm = 'date' | 'time' | 'local' | 'utc' | 'offset';

interface IsoString {
    readonly form: IsoStringForm;
    /** The date and time written in the string. A time has the date of January 1, 2000. */
    readonly fields: NgxDateTimeFields;
    /** The offset of the string in milliseconds, 0 for UTC and for the forms without one */
    readonly offset: number;
}

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_REGEX = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;
const DATE_TIME_REGEX =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/;

const MILLISECONDS_IN_MINUTE = 60_000;

/** The form of the strings of each kind of a new value */
const KIND_FORMS: Record<NonNullable<NgxIsoStringAdapterOptions['kind']>, IsoStringForm> = {
    dateTime: 'offset',
    date: 'date',
    time: 'time',
};

/** Reads a string of one of the forms. Null for any other value, and for a date or a time that does not exist. */
function parseIsoString(value: unknown): IsoString | null {
    if (typeof value !== 'string') {
        return null;
    }

    let form: IsoStringForm;
    let fields: NgxDateTimeFields;
    let offset = 0;
    let match: RegExpExecArray | null;
    if ((match = DATE_REGEX.exec(value))) {
        form = 'date';
        fields = createFields(+match[1], +match[2] - 1, +match[3]);
    } else if ((match = TIME_REGEX.exec(value))) {
        form = 'time';
        fields = createFields(2000, 0, 1, +match[1], +match[2], +(match[3] ?? 0));
    } else if ((match = DATE_TIME_REGEX.exec(value))) {
        fields = createFields(
            +match[1],
            +match[2] - 1,
            +match[3],
            +match[4],
            +match[5],
            +(match[6] ?? 0),
        );
        const zone = match[7];
        if (!zone) {
            form = 'local';
        } else if (zone === 'Z') {
            form = 'utc';
        } else {
            form = 'offset';
            const hours = +zone.slice(1, 3);
            const minutes = +zone.slice(4, 6);
            if (hours > 23 || minutes > 59) {
                return null;
            }
            offset = (zone[0] === '-' ? -1 : 1) * (hours * 60 + minutes) * MILLISECONDS_IN_MINUTE;
        }
    } else {
        return null;
    }
    return isRealDate(fields) ? { form, fields, offset } : null;
}

/** The offset as ISO 8601 writes it: +00:00, -05:00 */
function formatOffset(offset: number): string {
    const minutes = Math.round(offset / MILLISECONDS_IN_MINUTE);
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${minutes < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(minutes) / 60))}:${pad(Math.abs(minutes) % 60)}`;
}

/**
 * The adapter of the ISO 8601 strings of a backend: the ones that .NET writes, as an example.
 * A value is a string of one of the forms:
 * - a date and time with an offset or in UTC: 2026-12-09T09:36:33.9817231-05:00, 2026-12-09T14:36:33Z.
 *   It is a moment: the picker shows it on the clock of the time zone of the options, the one of the browser by default;
 * - a date and time without an offset: 2026-12-09T09:36:33. The picker shows it as it is;
 * - a date: 2026-12-09, the midnight of it in the picker;
 * - a time: 09:36:33, today in the picker.
 * The string of a changed value has the form of the one it replaces, the kind of the options gives the form of a new one.
 * The picker counts to the seconds: the string of a changed value has no fractions of a second.
 */
@Injectable()
export class IsoStringAdapter extends IntlDateTimeAdapter<string> {
    /** The current options: the ones of the ngxIsoStringAdapter directive or of provideNgxIsoStringAdapter() */
    private readonly options: () => NgxIsoStringAdapterOptions =
        inject(NGX_ISO_STRING_ADAPTER_OPTIONS_SOURCE, { optional: true }) ??
        (
            options => () =>
                options
        )(inject(NGX_ISO_STRING_ADAPTER_OPTIONS, { optional: true }) ?? {});

    /** The formatters that give the date and time on the clock of a time zone, by its name */
    private readonly clocks = new Map<string, Intl.DateTimeFormat>();

    constructor() {
        super();
        // The texts of the dates change with the options, the time zone, as with the locale
        let first = true;
        effect(() => {
            this.options();
            if (!first) {
                untracked(() => this.setLocale(this.getLocale()));
            }
            first = false;
        });
    }

    toFields(value: string): NgxDateTimeFields {
        const iso = parseIsoString(value);
        if (!iso) {
            throw Error(
                `IsoStringAdapter: "${value}" is not an ISO 8601 string of a date, a time or both.`,
            );
        }
        switch (iso.form) {
            case 'date':
            case 'local':
                return iso.fields;
            case 'time':
                return withTimeOf(this.clockFields(Date.now()), iso.fields);
            default:
                return this.clockFields(toUtcTime(iso.fields) - iso.offset);
        }
    }

    /**
     * The string of the form of the previous one, or of the kind of the options.
     * A date and time with an offset is the moment of them on the clock: a time that the clock shows twice
     * when the summer time ends is the one with the offset of the previous moment, the first one without it.
     * A time that the clock skips when the summer time starts moves forward by the skipped hour, as a native `Date` does.
     * A moment of the years before the time zones, when the offset of the clock had seconds, is written in UTC.
     */
    fromFields(fields: NgxDateTimeFields, previous?: string | null): string {
        const iso = parseIsoString(previous);
        const form = iso?.form ?? KIND_FORMS[this.options().kind ?? 'dateTime'];
        const [dateText, timeText] = toIsoString(fields).split('T');
        switch (form) {
            case 'date':
                return dateText;
            case 'time':
                return timeText;
            case 'local':
                return `${dateText}T${timeText}`;
            default: {
                const previousOffset =
                    iso && (iso.form === 'utc' || iso.form === 'offset')
                        ? this.clockOffset(toUtcTime(iso.fields) - iso.offset)
                        : undefined;
                return this.write(this.timeOfClock(fields, previousOffset), form);
            }
        }
    }

    /** The current date and time, the date or the time on the clock: the kind of the options gives the form */
    now(): string {
        const time = Math.floor(Date.now() / 1000) * 1000;
        const form = KIND_FORMS[this.options().kind ?? 'dateTime'];
        if (form === 'offset') {
            return this.write(time, form);
        }
        const [dateText, timeText] = toIsoString(this.clockFields(time)).split('T');
        return form === 'date' ? dateText : timeText;
    }

    /** A string of one of the forms, as it is. Null for any other value, and for a date or a time that does not exist. */
    deserialize(value: unknown): string | null {
        return parseIsoString(value) ? (value as string) : null;
    }

    /**
     * The string of a moment of whole seconds, in UTC or with the offset of the clock.
     * In UTC also when the offset has seconds, which a string does not write: the clock of New York
     * was 4:56:02 behind UTC before the time zones, and -04:56 would be another moment.
     */
    private write(time: number, form: 'utc' | 'offset'): string {
        if (form === 'offset') {
            const fields = this.clockFields(time);
            const offset = toUtcTime(fields) - time;
            if (offset % MILLISECONDS_IN_MINUTE === 0) {
                return `${toIsoString(fields)}${formatOffset(offset)}`;
            }
        }
        return `${toIsoString(this.clockFields(time, 'UTC'))}Z`;
    }

    /** The date and time of a moment on the clock of the time zone, the one of the options when none is given */
    private clockFields(time: number, timeZone = this.options().timeZone): NgxDateTimeFields {
        const zone = timeZone || undefined;
        const key = zone ?? '';
        let clock = this.clocks.get(key);
        if (!clock) {
            clock = new Intl.DateTimeFormat('en-US', {
                timeZone: zone,
                calendar: 'gregory',
                numberingSystem: 'latn',
                hourCycle: 'h23',
                year: 'numeric',
                month: 'numeric',
                day: 'numeric',
                hour: 'numeric',
                minute: 'numeric',
                second: 'numeric',
            });
            this.clocks.set(key, clock);
        }
        const parts = clock.formatToParts(time);
        const part = (type: Intl.DateTimeFormatPartTypes) =>
            Number(parts.find(p => p.type === type)?.value);
        return createFields(
            part('year'),
            part('month') - 1,
            part('day'),
            part('hour'),
            part('minute'),
            part('second'),
        );
    }

    /** The offset of the clock at a moment, in milliseconds */
    private clockOffset(time: number): number {
        const seconds = Math.floor(time / 1000) * 1000;
        return toUtcTime(this.clockFields(seconds)) - seconds;
    }

    /**
     * The moment that the clock shows the date and time at: with the preferred offset when the clock shows them
     * with it, the offset before a change of the offset first. The time that the clock skips moves forward.
     */
    private timeOfClock(fields: NgxDateTimeFields, preferredOffset?: number): number {
        const local = toUtcTime(fields);
        /** The moment with the offset, null when the clock does not show the date and time at it */
        const timeWith = (offset: number | undefined): number | null =>
            offset !== undefined && isSameFields(this.clockFields(local - offset), fields)
                ? local - offset
                : null;
        const offsetBefore = this.clockOffset(local - MILLISECONDS_IN_DAY);
        // The offset after the change is asked for only when the first two do not give the date and time
        return (
            timeWith(preferredOffset) ??
            timeWith(offsetBefore) ??
            timeWith(this.clockOffset(local + MILLISECONDS_IN_DAY)) ??
            local - offsetBefore
        );
    }
}
