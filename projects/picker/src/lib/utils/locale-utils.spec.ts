import {
    getDayPeriodName,
    getFirstDayOfWeek,
    getMinimalDaysInFirstWeek,
    getWeekNumber,
    isHour12Locale,
} from './locale-utils';

describe('isHour12Locale', () => {
    it('should take the clock of the locale from Intl', () => {
        expect(isHour12Locale('en-US')).toBe(true);
        expect(isHour12Locale('ru-RU')).toBe(false);
        expect(isHour12Locale('de')).toBe(false);
    });

    it('should take the 24-hour clock for a text that is not a locale', () => {
        expect(isHour12Locale('!')).toBe(false);
    });
});

describe('getFirstDayOfWeek', () => {
    it('should take the first day of the week of the locale from Intl', () => {
        expect(getFirstDayOfWeek('en-US')).toBe(0);
        expect(getFirstDayOfWeek('fr')).toBe(1);
        expect(getFirstDayOfWeek('ar-EG')).toBe(6);
    });

    it('should start the week on Monday for a locale of no region, as Intl does', () => {
        expect(getFirstDayOfWeek('unknown')).toBe(1);
    });

    it('should be Sunday for a text that is not a locale', () => {
        expect(getFirstDayOfWeek('not a locale')).toBe(0);
    });
});

describe('getWeekNumber', () => {
    it('should number the ISO 8601 weeks: Monday, the week 1 has the first Thursday of the year', () => {
        // January 1, 2021 is a Friday: it is in the last week of 2020
        expect(getWeekNumber(2021, 0, 1, 1, 4)).toBe(53);
        expect(getWeekNumber(2021, 0, 4, 1, 4)).toBe(1);
        // December 31, 2024 is a Tuesday: it is in the first week of 2025
        expect(getWeekNumber(2024, 11, 31, 1, 4)).toBe(1);
        expect(getWeekNumber(2026, 5, 15, 1, 4)).toBe(25);
    });

    it('should number the US weeks: Sunday, the week 1 has January 1', () => {
        // January 1, 2026 is a Thursday: its week starts on Sunday, December 28, 2025
        expect(getWeekNumber(2025, 11, 28, 0, 1)).toBe(1);
        expect(getWeekNumber(2026, 0, 3, 0, 1)).toBe(1);
        expect(getWeekNumber(2026, 0, 4, 0, 1)).toBe(2);
        expect(getWeekNumber(2026, 11, 20, 0, 1)).toBe(52);
        // The week of January 1, 2027
        expect(getWeekNumber(2026, 11, 27, 0, 1)).toBe(1);
    });

    it('should number the weeks that start on Saturday', () => {
        // January 1, 2026 is a Thursday: the week of Saturday, December 27, 2025 has 2 days of 2026
        expect(getWeekNumber(2025, 11, 27, 6, 1)).toBe(1);
        expect(getWeekNumber(2026, 0, 3, 6, 1)).toBe(2);
        // They are not enough for the week 1 of 4 days: it is the last week of 2025
        expect(getWeekNumber(2025, 11, 27, 6, 4)).toBe(52);
        expect(getWeekNumber(2026, 0, 3, 6, 4)).toBe(1);
    });

    it('should number the weeks of a year below 100', () => {
        // January 1 of the year 26 is a Thursday, the one of 1926 is a Friday of the week 53
        expect(getWeekNumber(26, 0, 1, 1, 4)).toBe(1);
        // January 1 of the year 100 is a Friday of the week 53 of the year 99
        expect(getWeekNumber(100, 0, 1, 1, 4)).toBe(53);
    });
});

describe('getMinimalDaysInFirstWeek', () => {
    it('should take the days of the week 1 from the region of the locale', () => {
        expect(getMinimalDaysInFirstWeek('de')).toBe(4);
        expect(getMinimalDaysInFirstWeek('ru-RU')).toBe(4);
        expect(getMinimalDaysInFirstWeek('en-GB')).toBe(4);
        expect(getMinimalDaysInFirstWeek('en-US')).toBe(1);
        // The region of a locale with no region: en is en-US
        expect(getMinimalDaysInFirstWeek('en')).toBe(1);
        // French of Canada: the region decides, not the language
        expect(getMinimalDaysInFirstWeek('fr-CA')).toBe(1);
        expect(getMinimalDaysInFirstWeek('ar-EG')).toBe(1);
    });

    it('should be 1 for a text that is not a locale', () => {
        expect(getMinimalDaysInFirstWeek('not a locale')).toBe(1);
    });
});

describe('getDayPeriodName', () => {
    it('should take the names of the morning and the afternoon of the locale from Intl', () => {
        expect(getDayPeriodName('en-US', false)).toBe('AM');
        expect(getDayPeriodName('en-US', true)).toBe('PM');
        expect(getDayPeriodName('ar-EG', false)).toBe('ص');
        expect(getDayPeriodName('ar-EG', true)).toBe('م');
        expect(getDayPeriodName('ja', true)).toBe('午後');
    });

    it('should be AM and PM for a text that is not a locale', () => {
        expect(getDayPeriodName('not a locale', true)).toBe('PM');
    });
});
