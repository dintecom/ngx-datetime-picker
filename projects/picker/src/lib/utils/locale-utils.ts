import {
    addDays,
    compareFields,
    createFields,
    differenceInDays,
    getDayOfWeek,
    toUtcTime,
} from './date-fields';

/**
 * The text without the directionality characters that Intl adds in some locales (ar, he, fa):
 * they are not typed and interfere with parsing.
 */
export function stripDirectionality(text: string): string {
    return text.replace(/[\u200e\u200f\u061c]/g, '');
}

/** Whether the hour cycle of Intl is one of the 12-hour clock */
export function isHour12Cycle(hourCycle: string | undefined): boolean {
    return hourCycle === 'h11' || hourCycle === 'h12';
}

/** The value of the key, made once: the Intl objects of a locale are costly to make */
function cached<V>(cache: Map<string, V>, key: string, create: () => V): V {
    let value = cache.get(key);
    if (value === undefined) {
        value = create();
        cache.set(key, value);
    }
    return value;
}

/** The numbers in the digits of a locale, and the digits of the locale read back */
export interface LocaleDigits {
    /** The number in the digits of the locale, `١٣` for 13 in ar-EG, with leading zeros up to minDigits */
    format(value: number, minDigits?: number): string;
    /** The text with the digits of the locale replaced by the Latin ones */
    toLatin(text: string): string;
}

const digitsOfLocales = new Map<string, LocaleDigits>();

/** The digits of the locale, from Intl. The Latin ones for a text that is not a locale. */
export function localeDigits(locale: string): LocaleDigits {
    return cached(digitsOfLocales, locale, () => {
        let formatter: Intl.NumberFormat;
        try {
            formatter = new Intl.NumberFormat(locale || undefined, { useGrouping: false });
        } catch {
            formatter = new Intl.NumberFormat('en-US', { useGrouping: false });
        }
        const options = formatter.resolvedOptions();
        const zero = formatter.format(0);
        return {
            format: (value, minDigits = 1) => {
                const text = formatter.format(value);
                return zero.repeat(Math.max(0, minDigits - text.length)) + text;
            },
            toLatin: latinDigitsOf(options.locale, options.numberingSystem),
        };
    });
}

/** Replaces the digits of the numbering system with the Latin ones, e.g. `٢٠٢٦` with `2026`. */
export function latinDigitsOf(locale: string, numberingSystem: string): (text: string) => string {
    if (numberingSystem === 'latn') {
        return text => text;
    }

    const digits = Array.from(
        new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false }).format(9876543210),
    ).reverse();
    if (digits.length !== 10) {
        return text => text;
    }

    return text =>
        Array.from(text, char => {
            const digit = digits.indexOf(char);
            return digit < 0 ? char : String(digit);
        }).join('');
}

/** The week info of Intl.Locale: the browsers have it, the ES2022 lib of TypeScript does not */
interface WeekInfo {
    /** The first day of the week, from 1 (Monday) to 7 (Sunday) */
    firstDay: number;
    /** The days of the year that the week 1 has at least: the browsers no longer give it */
    minimalDays?: number;
}
type LocaleWithWeekInfo = Intl.Locale & { getWeekInfo?(): WeekInfo };

/**
 * The regions where the week 1 has at least 4 days of the year, as in ISO 8601: the minDays of the week data
 * of CLDR. The week 1 of the other regions is the week of January 1.
 */
const FOUR_DAY_FIRST_WEEK_REGIONS = new Set([
    'AD',
    'AN',
    'AT',
    'AX',
    'BE',
    'BG',
    'CH',
    'CZ',
    'DE',
    'DK',
    'EE',
    'ES',
    'FI',
    'FJ',
    'FO',
    'FR',
    'GB',
    'GF',
    'GG',
    'GI',
    'GP',
    'GR',
    'HU',
    'IE',
    'IM',
    'IS',
    'IT',
    'JE',
    'LI',
    'LT',
    'LU',
    'MC',
    'MQ',
    'NL',
    'NO',
    'PL',
    'PT',
    'RE',
    'RU',
    'SE',
    'SJ',
    'SK',
    'SM',
    'VA',
]);

// What the functions below gave for a locale. The day period names have AM or PM before the locale.
const firstDaysOfWeek = new Map<string, number>();
const minimalDaysInFirstWeeks = new Map<string, number>();
const dayPeriodNames = new Map<string, string>();
const hour12Locales = new Map<string, boolean>();

/**
 * The first day of the week of the locale, from the week info of Intl: 0 is Sunday, 6 is Saturday.
 * Sunday for a text that is not a locale, and in a browser without the week info.
 */
export function getFirstDayOfWeek(locale: string): number {
    return cached(firstDaysOfWeek, locale, () => {
        try {
            const firstDay = (new Intl.Locale(locale) as LocaleWithWeekInfo).getWeekInfo?.()
                .firstDay;
            // Intl counts the days from 1 (Monday) to 7 (Sunday)
            return firstDay ? firstDay % 7 : 0;
        } catch {
            return 0;
        }
    });
}

/**
 * The days of the year that the week 1 has at least in the locale: 4 for ISO 8601 (de, fr),
 * 1 for the week of January 1 (en-US). Intl took it out of the week info, so it comes from the region
 * of the locale, unless the browser still gives it. 1 for a text that is not a locale.
 */
export function getMinimalDaysInFirstWeek(locale: string): number {
    return cached(minimalDaysInFirstWeeks, locale, () => {
        try {
            const intlLocale: LocaleWithWeekInfo = new Intl.Locale(locale);
            return (
                intlLocale.getWeekInfo?.().minimalDays ||
                (FOUR_DAY_FIRST_WEEK_REGIONS.has(intlLocale.maximize().region ?? '') ? 4 : 1)
            );
        } catch {
            return 1;
        }
    });
}

/**
 * The name of the morning or the afternoon of the 12-hour clock in the locale, from Intl:
 * AM and PM in English, ص and م in Arabic. AM and PM for a text that is not a locale.
 */
export function getDayPeriodName(locale: string, isPM: boolean): string {
    const fallback = isPM ? 'PM' : 'AM';
    return cached(dayPeriodNames, `${fallback} ${locale}`, () => {
        try {
            const parts = new Intl.DateTimeFormat(locale, {
                hour: 'numeric',
                hour12: true,
                timeZone: 'UTC',
            }).formatToParts(toUtcTime(createFields(2017, 0, 1, isPM ? 13 : 1)));
            // Without the directionality characters, as in the text of the input
            return (
                stripDirectionality(parts.find(part => part.type === 'dayPeriod')?.value ?? '') ||
                fallback
            );
        } catch {
            // Not a locale
            return fallback;
        }
    });
}

/** Whether the locale has the 12-hour clock, from the hour cycle of Intl. The 24-hour one for a text that is not a locale. */
export function isHour12Locale(locale: string): boolean {
    return cached(hour12Locales, locale, () => {
        try {
            return isHour12Cycle(
                new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle,
            );
        } catch {
            return false;
        }
    });
}

/**
 * The number of the week of the date in its year. The weeks start on the first day (0 is Sunday),
 * the week 1 is the first one that has at least minimalDays days of the year:
 * ISO 8601 is Monday and 4 days, the US is Sunday and 1 day. A week of the end of December
 * may be the week 1 of the next year, a week of the start of January the last one of the year before.
 */
export function getWeekNumber(
    year: number,
    month: number,
    date: number,
    firstDay: number,
    minimalDays: number,
): number {
    const day = createFields(year, month, date);
    const weekStart = addDays(day, -((getDayOfWeek(day) - firstDay + 7) % 7));
    const firstWeekStart = (weekYear: number) => {
        const january1 = createFields(weekYear, 0, 1);
        const daysBefore = (getDayOfWeek(january1) - firstDay + 7) % 7;
        // The week of January 1 is the week 1 when it has enough days of the year
        return addDays(january1, (7 - daysBefore >= minimalDays ? 0 : 7) - daysBefore);
    };
    let weekYear = year + 1;
    while (compareFields(weekStart, firstWeekStart(weekYear)) < 0) {
        weekYear--;
    }
    return differenceInDays(weekStart, firstWeekStart(weekYear)) / 7 + 1;
}
