import {
    completeFields,
    createFields,
    isRealDate,
    NgxDateTimeFields,
    toUtcTime,
} from '../../utils/date-fields';
import { stripDirectionality } from '../../utils/locale-utils';
import type { DateTimeCalendar } from '../calendars/date-time-calendar';
import { DateTimeAdapter, NgxTimerFormat } from './date-time-adapter';
import { isIntlFormat } from './intl-format';
import {
    createIntlFormatter,
    getIntlCalendarYearRange,
    getIntlYearRange,
    hasIntlCalendar,
    parseIntlCalendarText,
    parseIntlFormat,
} from './intl-text';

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
 * It writes and reads the texts in the calendar of the picker when Intl has it, the Gregorian texts in another one.
 */
export abstract class IntlDateTimeAdapter<T> extends DateTimeAdapter<T> {
    /**
     * The formatters of the current locale by their calendar and their format.
     * Creating a formatter is costly, and a month view formats the labels of 42 days with the same one.
     */
    private readonly formatters = new Map<string, WeakMap<object, Intl.DateTimeFormat>>();

    /** The names of the current locale by their kind and style: the views ask for them on every navigation */
    private readonly names = new Map<string, readonly string[]>();

    override setLocale(locale: string): void {
        this.formatters.clear();
        this.names.clear();
        super.setLocale(locale);
    }

    format(
        date: NgxDateTimeFields,
        displayFormat: Intl.DateTimeFormatOptions,
        calendar?: DateTimeCalendar,
    ): string {
        return this.formatWith(this.getFormatter(displayFormat, calendar), date);
    }

    /** Reads the text that the formatter of the display format writes. Null for the formats of another adapter. */
    parse(
        text: string,
        displayFormat: Intl.DateTimeFormatOptions,
        base: NgxDateTimeFields,
        calendar?: DateTimeCalendar,
    ): NgxDateTimeFields | null {
        if (!isIntlFormat(displayFormat)) {
            return null;
        }
        if (isOtherCalendar(calendar)) {
            return parseIntlCalendarText(
                text,
                this.getFormatter(displayFormat, calendar),
                calendar,
                base,
            );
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
     * In another calendar of Intl any year is typed with its digits: the hundred years around the current one
     * for a 2-digit year, but a Japanese one, whose era tells the century.
     */
    getYearRange(
        displayFormat: Intl.DateTimeFormatOptions,
        calendar?: DateTimeCalendar,
    ): [number, number] | null {
        if (!isIntlFormat(displayFormat)) {
            return null;
        }
        if (isOtherCalendar(calendar)) {
            return getIntlCalendarYearRange(
                this.getFormatter(displayFormat, calendar),
                this.currentYear(calendar),
            );
        }
        return getIntlYearRange(this.getFormatter(displayFormat), this.currentYear());
    }

    /** Intl writes and reads the texts in its calendars; in another one, the Gregorian texts */
    override supportsCalendar(calendar: DateTimeCalendar): boolean {
        return hasIntlCalendar(calendar.id);
    }

    /**
     * The format with the seconds of the timer and its clock, unless the format has its own one.
     * A format with a dateStyle only stays: it has no time.
     */
    override getTimerFormat(
        displayFormat: Intl.DateTimeFormatOptions,
        timer: NgxTimerFormat,
    ): Intl.DateTimeFormatOptions {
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

    getYearName(year: number, calendar?: DateTimeCalendar): string {
        const firstDay = isOtherCalendar(calendar)
            ? calendar.startOfYear(year)
            : createFields(year, 0, 1);
        return this.formatWith(this.getFormatter(YEAR_NAME_FORMAT, calendar), firstDay);
    }

    /** The months of the year of the calendar, the current year when none is given */
    getMonthNames(
        style: 'long' | 'short' | 'narrow',
        year?: number,
        calendar?: DateTimeCalendar,
    ): string[] {
        if (isOtherCalendar(calendar)) {
            const yearOfCalendar = year ?? this.currentYear(calendar);
            return this.namesOf(`month ${style} ${calendar.id} ${yearOfCalendar}`, () => {
                const formatter = this.createFormatter({ month: style }, calendar.id);
                return Array.from(
                    { length: calendar.getMonthsInYear(yearOfCalendar) },
                    (_, month) =>
                        this.formatWith(
                            formatter,
                            calendar.fromCalendarDate({ year: yearOfCalendar, month, date: 1 }),
                        ),
                );
            });
        }
        return this.namesOf(`month ${style}`, () => {
            const formatter = this.createFormatter({ month: style });
            return Array.from({ length: 12 }, (_, month) =>
                this.formatWith(formatter, createFields(2017, month, 1)),
            );
        });
    }

    getDayOfWeekNames(style: 'long' | 'short' | 'narrow'): string[] {
        return this.namesOf(`weekday ${style}`, () => {
            const formatter = this.createFormatter({ weekday: style });
            // January 1, 2017 is a Sunday
            return Array.from({ length: 7 }, (_, day) =>
                this.formatWith(formatter, createFields(2017, 0, day + 1)),
            );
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
                        .find(part => part.type === 'day')?.value ?? String(day + 1),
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

    /** The year that a 2-digit year of a format is the closest to, the one of the calendar */
    private currentYear(calendar?: DateTimeCalendar): number {
        const now = this.toFields(this.now());
        return calendar ? calendar.toCalendarDate(now).year : now.year;
    }

    /**
     * The formatter of a display format, the only one for it:
     * format() writes the text with it, and parse() reads the text by it.
     */
    private getFormatter(
        displayFormat: Intl.DateTimeFormatOptions,
        calendar?: DateTimeCalendar,
    ): Intl.DateTimeFormat {
        const calendarId = isOtherCalendar(calendar) ? calendar.id : 'gregory';
        if (!isIntlFormat(displayFormat)) {
            // Not a key for the cache, Intl tells what is wrong with the format
            return this.createFormatter(displayFormat, calendarId);
        }

        let formatters = this.formatters.get(calendarId);
        if (!formatters) {
            formatters = new WeakMap();
            this.formatters.set(calendarId, formatters);
        }
        let formatter = formatters.get(displayFormat);
        if (!formatter) {
            formatter = this.createFormatter(displayFormat, calendarId);
            formatters.set(displayFormat, formatter);
        }
        return formatter;
    }

    /**
     * A formatter in UTC: formatWith() gives it the date and time on the clock as the UTC ones.
     * In the calendar of the picker, not the one of the locale, with the names and the digits of the locale:
     * fa and th have the Persian and the Buddhist calendars by default, `۲۰۲۶/۲/۱۳` in fa with the Gregorian one.
     */
    private createFormatter(
        displayFormat: Intl.DateTimeFormatOptions,
        calendar = 'gregory',
    ): Intl.DateTimeFormat {
        return createIntlFormatter(this.getLocale(), {
            ...displayFormat,
            calendar,
            timeZone: 'utc',
        });
    }

    /**
     * Formats the date and time on the clock with a formatter in UTC: no rules of a time zone apply to them.
     * Without the directionality characters that some locales add.
     */
    private formatWith(formatter: Intl.DateTimeFormat, date: NgxDateTimeFields): string {
        return stripDirectionality(formatter.format(toUtcTime(date)));
    }
}

/**
 * Whether the texts are the ones of a calendar of Intl other than the Gregorian one.
 * The texts of a calendar that Intl has not are the Gregorian ones.
 */
function isOtherCalendar(calendar: DateTimeCalendar | undefined): calendar is DateTimeCalendar {
    return calendar !== undefined && calendar.id !== 'gregory' && hasIntlCalendar(calendar.id);
}
