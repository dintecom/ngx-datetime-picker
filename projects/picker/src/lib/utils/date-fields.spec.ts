import {
    addDays,
    addMonths,
    addSeconds,
    addYears,
    clampFields,
    compareFields,
    completeFields,
    createFields,
    differenceInDays,
    differenceInSeconds,
    getDayOfWeek,
    getDaysInMonth,
    isRealDate,
    isSameDay,
    isSameFields,
    startOfDay,
    toIsoString,
    toUtcTime,
    withTimeOf,
} from './date-fields';

describe('date fields', () => {
    it('should count the days of a month', () => {
        expect(getDaysInMonth(2026, 0)).toBe(31);
        expect(getDaysInMonth(2026, 1)).toBe(28);
        expect(getDaysInMonth(2024, 1)).toBe(29);
        expect(getDaysInMonth(1900, 1)).toBe(28);
        expect(getDaysInMonth(2000, 1)).toBe(29);
        expect(getDaysInMonth(2026, 3)).toBe(30);
        expect(getDaysInMonth(2026, 11)).toBe(31);
    });

    it('should compare by the date and the time', () => {
        const date = createFields(2026, 1, 13, 13, 5, 9);

        expect(compareFields(date, createFields(2026, 1, 13, 13, 5, 9))).toBe(0);
        expect(compareFields(date, createFields(2026, 1, 13, 13, 5, 10))).toBe(-1);
        expect(compareFields(date, createFields(2025, 11, 31, 23, 59, 59))).toBe(1);
        expect(isSameFields(date, { ...date })).toBe(true);
        expect(isSameFields(date, null)).toBe(false);
        expect(isSameFields(null, null)).toBe(true);
        expect(isSameDay(date, createFields(2026, 1, 13))).toBe(true);
        expect(isSameDay(date, createFields(2026, 1, 14, 13, 5, 9))).toBe(false);
        expect(isSameDay(null, null)).toBe(false);
    });

    it('should keep a date between the min and the max', () => {
        const min = createFields(2026, 1, 10);
        const max = createFields(2026, 1, 20);

        expect(clampFields(createFields(2026, 1, 1), min, max)).toBe(min);
        expect(clampFields(createFields(2026, 1, 25), min, max)).toBe(max);
        expect(clampFields(createFields(2026, 1, 15), min, max)).toEqual(createFields(2026, 1, 15));
        expect(clampFields(createFields(2026, 1, 1), null, null)).toEqual(createFields(2026, 1, 1));
    });

    it('should take the day and the time apart', () => {
        const date = createFields(2026, 1, 13, 13, 5, 9);

        expect(startOfDay(date)).toEqual(createFields(2026, 1, 13, 0, 0, 0));
        expect(withTimeOf(createFields(2030, 0, 1), date)).toEqual(
            createFields(2030, 0, 1, 13, 5, 9),
        );
    });

    it('should tell the day of the week', () => {
        // February 13, 2026 is a Friday
        expect(getDayOfWeek(createFields(2026, 1, 13))).toBe(5);
        expect(getDayOfWeek(createFields(2026, 1, 15, 23, 59, 59))).toBe(0);
        // January 1 of the year 26 is a Thursday, the one of 1926 is a Friday
        expect(getDayOfWeek(createFields(26, 0, 1))).toBe(4);
    });

    it('should add the days over the months and the years', () => {
        const date = createFields(2025, 11, 31, 13, 5, 9);

        expect(addDays(date, 1)).toEqual(createFields(2026, 0, 1, 13, 5, 9));
        expect(addDays(date, -31)).toEqual(createFields(2025, 10, 30, 13, 5, 9));
        expect(addDays(createFields(2024, 1, 28), 1)).toEqual(createFields(2024, 1, 29));
        // A day has 24 hours on the clock, also when the summer time starts: March 8, 2026 in the US
        expect(addDays(createFields(2026, 2, 7, 2, 30), 1)).toEqual(
            createFields(2026, 2, 8, 2, 30),
        );
        expect(addDays(createFields(99, 11, 31), 1)).toEqual(createFields(100, 0, 1));
    });

    it('should add the months and the years to the same day, the last one of a shorter month', () => {
        expect(addMonths(createFields(2026, 0, 31, 13, 5, 9), 1)).toEqual(
            createFields(2026, 1, 28, 13, 5, 9),
        );
        expect(addMonths(createFields(2026, 0, 15), 12)).toEqual(createFields(2027, 0, 15));
        expect(addMonths(createFields(2026, 0, 15), -1)).toEqual(createFields(2025, 11, 15));
        expect(addMonths(createFields(2026, 0, 15), -13)).toEqual(createFields(2024, 11, 15));
        expect(addYears(createFields(2024, 1, 29), 1)).toEqual(createFields(2025, 1, 28));
        expect(addYears(createFields(2024, 1, 29), -4)).toEqual(createFields(2020, 1, 29));
    });

    it('should add the seconds on the clock', () => {
        expect(addSeconds(createFields(2025, 11, 31, 23, 59, 59), 1)).toEqual(
            createFields(2026, 0, 1),
        );
        expect(addSeconds(createFields(2026, 0, 1), -3600)).toEqual(createFields(2025, 11, 31, 23));
        // No rules of a time zone apply: the clock of the fields skips nothing
        expect(addSeconds(createFields(2026, 2, 8, 1, 30), 3600)).toEqual(
            createFields(2026, 2, 8, 2, 30),
        );
    });

    it('should count as the Gregorian calendar of the native Date does, over the years and the eras', () => {
        // Not Date.UTC(): it reads a year from 0 to 99 as one of the 1900s
        const utcOf = (year: number, month: number, date: number) =>
            new Date(0).setUTCFullYear(year, month, date);
        const start = createFields(-401, 0, 1, 13, 5, 9);
        const startTime = utcOf(-401, 0, 1);

        // A step that is no multiple of a week, a month or a year: every day of the week and of the year comes
        for (let days = 0; days < 1_100_000; days += 97) {
            const expected = new Date(startTime + days * 86_400_000);
            const date = addDays(start, days);

            expect([date.year, date.month, date.date, getDayOfWeek(date)], `${days} days`).toEqual([
                expected.getUTCFullYear(),
                expected.getUTCMonth(),
                expected.getUTCDate(),
                expected.getUTCDay(),
            ]);
            expect(differenceInDays(date, start)).toBe(days);
            expect(toUtcTime(date)).toBe(expected.getTime() + (13 * 3600 + 5 * 60 + 9) * 1000);
        }
    });

    it('should give the time of the date and time on the clock of UTC', () => {
        expect(toUtcTime(createFields(1970, 0, 1))).toBe(0);
        expect(toUtcTime(createFields(2026, 1, 13, 13, 5, 9))).toBe(
            Date.UTC(2026, 1, 13, 13, 5, 9),
        );
        expect(toUtcTime(createFields(1969, 11, 31, 23, 59, 59))).toBe(-1000);
    });

    it('should count the days and the seconds between two dates', () => {
        expect(
            differenceInDays(createFields(2026, 1, 1), createFields(2026, 0, 31, 23, 59, 59)),
        ).toBe(1);
        expect(differenceInDays(createFields(2026, 0, 31, 23), createFields(2026, 0, 31))).toBe(0);
        expect(differenceInDays(createFields(2025, 0, 1), createFields(2026, 0, 1))).toBe(-365);
        expect(
            differenceInSeconds(createFields(2026, 0, 1, 1), createFields(2026, 0, 1, 0, 0, 30)),
        ).toBe(3570);
    });

    it('should tell the fields that make no date', () => {
        expect(isRealDate(createFields(2024, 1, 29))).toBe(true);
        expect(isRealDate(createFields(2026, 1, 29))).toBe(false);
        expect(isRealDate(createFields(2026, 12, 1))).toBe(false);
        expect(isRealDate(createFields(2026, 0, 0))).toBe(false);
        expect(isRealDate(createFields(2026, 0, 1, 24))).toBe(false);
        expect(isRealDate(createFields(2026, 0, 1, 23, 60))).toBe(false);
        expect(isRealDate(createFields(2026, 0, 1, 23, 59, 60))).toBe(false);
        expect(isRealDate(createFields(NaN, 0, 1))).toBe(false);
    });

    it('should write the ISO 8601 text of the date and time on the clock', () => {
        expect(toIsoString(createFields(2026, 1, 13, 9, 5))).toBe('2026-02-13T09:05:00');
        expect(toIsoString(createFields(999, 11, 31, 23, 59, 59))).toBe('0999-12-31T23:59:59');
        expect(toIsoString(createFields(12026, 0, 1))).toBe('+012026-01-01T00:00:00');
        expect(toIsoString(createFields(-1, 0, 1))).toBe('-000001-01-01T00:00:00');
    });
});

describe('completeFields', () => {
    // The base date has every field, none of them may leak into the smaller ones
    const BASE = createFields(2026, 0, 31, 23, 59, 58);

    it('should start the period of the fields smaller than the known ones', () => {
        expect(completeFields({ year: 2024 }, BASE)).toEqual(createFields(2024, 0, 1));
        expect(completeFields({ year: 2026, month: 8 }, BASE)).toEqual(createFields(2026, 8, 1));
        expect(completeFields({ year: 2026, month: 8, date: 13 }, BASE)).toEqual(
            createFields(2026, 8, 13),
        );
        expect(completeFields({ year: 2026, month: 8, date: 13, hours: 7 }, BASE)).toEqual(
            createFields(2026, 8, 13, 7),
        );
    });

    it('should take the fields larger than the known ones from the base date', () => {
        expect(completeFields({ hours: 13, minutes: 5 }, BASE)).toEqual(
            createFields(2026, 0, 31, 13, 5),
        );
        expect(completeFields({ minutes: 5 }, BASE)).toEqual(createFields(2026, 0, 31, 23, 5));
        expect(completeFields({ month: 1, date: 13 }, BASE)).toEqual(createFields(2026, 1, 13));
        expect(completeFields({ date: 13 }, BASE)).toEqual(createFields(2026, 0, 13));
    });

    it('should give the fields that make no date as they are', () => {
        expect(isRealDate(completeFields({ year: 2026, month: 1, date: 31 }, BASE))).toBe(false);
        // The day of the base date is not in the typed month
        expect(isRealDate(completeFields({ month: 1, hours: 7 }, BASE))).toBe(false);
    });
});
