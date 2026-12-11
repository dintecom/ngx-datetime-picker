import { completeFields, createFields, isRealDate, NgxDateTimeFields, toUtcTime } from '../../utils/date-fields';
import { createIntlFormatter, getIntlYearRange, parseIntlFormat, stripDirectionality } from '../../utils/date-utils';
import { DateTimeAdapter, NgxTimerFormat } from './date-time-adapter';
import { isIntlFormat } from './intl-format';

/** The format of the name of a year */
const YEAR_NAME_FORMAT: Intl.DateTimeFormatOptions = { year: 'numeric' };

/**
 * The formats with the time of the timer, by the format they are made of and by what they add to it.
 * The adapter keeps a formatter for each format object: the pickers with the same timer share one.
 */
const timerFormats = new WeakMap<object, Map<string, Intl.DateTimeFormatOptions>>();

/**
 * The base of the adapters that write and read the texts and give the names with Intl, in the locale:
 * a format is Intl.DateTimeFormatOptions. Such an adapter has four methods to write, the ones of the dates
 * of its type: toFields(), fromFields(), now() and deserialize().
 * An adapter with the formats and the names of its date library extends DateTimeAdapter instead.
 */
export abstract class IntlDateTimeAdapter<T> extends DateTimeAdapter<T> {
    /**
     * The formatters of the current locale by their format.
     * Creating a formatter is costly, and a month view formats the labels of 42 days with the same one.
     */
    private formatters = new WeakMap<object, Intl.DateTimeFormat>();

    /** The names of the current locale by their kind and style: the views ask for them on every navigation */
    private readonly names = new Map<string, readonly string[]>();

    override setLocale(locale: string): void {
        this.formatters = new WeakMap();
        this.names.clear();
        super.setLocale(locale);
    }

    format(date: NgxDateTimeFields, displayFormat: Intl.DateTimeFormatOptions): string {
        return this.formatWith(this.getFormatter(displayFormat), date);
    }

    /** Reads the text that the formatter of the display format writes. Null for the formats of another adapter. */
    parse(text: string, displayFormat: Intl.DateTimeFormatOptions, base: NgxDateTimeFields): NgxDateTimeFields | null {
        if (!isIntlFormat(displayFormat)) {
            return null;
        }
        const known = parseIntlFormat(text, this.getFormatter(displayFormat), this.currentYear());
        if (!known) {
            return null;
        }
        const fields = completeFields(known, base);
        return isRealDate(fields) ? fields : null;
    }

    /**
     * 1000–9999 for a year of all its digits, which is typed with four of them, the hundred years around
     * the current one for a 2-digit year, any year for a format without one.
     */
    getYearRange(displayFormat: Intl.DateTimeFormatOptions): [number, number] | null {
        if (!isIntlFormat(displayFormat)) {
            return null;
        }
        return getIntlYearRange(this.getFormatter(displayFormat), this.currentYear());
    }

    /**
     * The format with the seconds of the timer and its clock, unless the format has its own one.
     * A format with a dateStyle only stays: it has no time.
     */
    override getTimerFormat(displayFormat: Intl.DateTimeFormatOptions, timer: NgxTimerFormat): Intl.DateTimeFormatOptions {
        const format = displayFormat;
        if (!isIntlFormat(format) || (format.dateStyle && !format.timeStyle)) {
            return format;
        }
        const added: Intl.DateTimeFormatOptions = {};
        if (timer.seconds) {
            if (!format.timeStyle) {
                added.second = 'numeric';
            } else if (format.timeStyle === 'short') {
                // Intl takes no fields next to its styles: the medium style is the short one with the seconds
                added.timeStyle = 'medium';
            }
        }
        if (timer.hour12 !== null && !('hour12' in format) && !('hourCycle' in format)) {
            added.hour12 = timer.hour12;
        }
        if (!Object.keys(added).length) {
            return format;
        }

        let derived = timerFormats.get(format);
        if (!derived) {
            derived = new Map();
            timerFormats.set(format, derived);
        }
        const key = JSON.stringify(added);
        let result = derived.get(key);
        if (!result) {
            result = { ...format, ...added };
            derived.set(key, result);
        }
        return result;
    }

    override getFormatHour12(displayFormat: Intl.DateTimeFormatOptions): boolean | null {
        if (!isIntlFormat(displayFormat)) {
            return null;
        }
        const { hour12, hourCycle } = displayFormat;
        return hour12 ?? (hourCycle ? hourCycle === 'h11' || hourCycle === 'h12' : null);
    }

    getYearName(year: number): string {
        return this.formatWith(this.getFormatter(YEAR_NAME_FORMAT), createFields(year, 0, 1));
    }

    getMonthNames(style: 'long' | 'short' | 'narrow'): string[] {
        return this.namesOf(`month ${style}`, () => {
            const formatter = this.createFormatter({ month: style });
            return Array.from({ length: 12 }, (_, month) => this.formatWith(formatter, createFields(2017, month, 1)));
        });
    }

    getDayOfWeekNames(style: 'long' | 'short' | 'narrow'): string[] {
        return this.namesOf(`weekday ${style}`, () => {
            const formatter = this.createFormatter({ weekday: style });
            // January 1, 2017 is a Sunday
            return Array.from({ length: 7 }, (_, day) => this.formatWith(formatter, createFields(2017, 0, day + 1)));
        });
    }

    /** In the digits of the locale: ١٣ in ar-EG. The day alone, without the 日 that Intl writes after it in ja and zh. */
    getDateNames(): string[] {
        return this.namesOf('date', () => {
            const formatter = this.createFormatter({ day: 'numeric' });
            return Array.from(
                { length: 31 },
                (_, day) =>
                    formatter
                        .formatToParts(toUtcTime(createFields(2017, 0, day + 1)))
                        .find(part => part.type === 'day')?.value ?? String(day + 1)
            );
        });
    }

    /** The names of the key, made once for the locale. A copy: the caller may change its array. */
    private namesOf(key: string, create: () => string[]): string[] {
        let names = this.names.get(key);
        if (!names) {
            names = create();
            this.names.set(key, names);
        }
        return [...names];
    }

    /** The year that a 2-digit year of a format is the closest to */
    private currentYear(): number {
        return this.toFields(this.now()).year;
    }

    /**
     * The formatter of a display format, the only one for it:
     * format() writes the text with it, and parse() reads the text by it.
     */
    private getFormatter(displayFormat: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
        if (!isIntlFormat(displayFormat)) {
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
     * A formatter in UTC: formatWith() gives it the date and time on the clock as the UTC ones.
     * In the Gregorian calendar, the one of the calendar of the picker, with the names and the digits of the locale:
     * fa and th have the Persian and the Buddhist calendars by default, `۲۰۲۶/۲/۱۳` in fa.
     */
    private createFormatter(displayFormat: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
        return createIntlFormatter(this.getLocale(), { ...displayFormat, calendar: 'gregory', timeZone: 'utc' });
    }

    /**
     * Formats the date and time on the clock with a formatter in UTC: no rules of a time zone apply to them.
     * Without the directionality characters that some locales add.
     */
    private formatWith(formatter: Intl.DateTimeFormat, date: NgxDateTimeFields): string {
        return stripDirectionality(formatter.format(toUtcTime(date)));
    }
}
