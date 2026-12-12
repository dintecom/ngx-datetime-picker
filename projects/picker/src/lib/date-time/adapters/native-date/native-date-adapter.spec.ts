import { TestBed } from '@angular/core/testing';
import { createFields } from '../../../utils/date-fields';
import { NGX_DATE_TIME_LOCALE } from '../date-time-adapter';
import { NativeDateAdapter } from './native-date-adapter';

describe('NativeDateAdapter', () => {
    let adapter: NativeDateAdapter;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [NativeDateAdapter, { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' }],
        });
        adapter = TestBed.inject(NativeDateAdapter);
    });

    it('should give the date and time on the local clock, and the date of them', () => {
        const date = new Date(2026, 1, 13, 13, 5, 9, 250);

        expect(adapter.toFields(date)).toEqual(createFields(2026, 1, 13, 13, 5, 9));
        // The fields have no milliseconds
        expect(adapter.fromFields(createFields(2026, 1, 13, 13, 5, 9))).toEqual(
            new Date(2026, 1, 13, 13, 5, 9),
        );
    });

    it('should make the dates of the years below 100', () => {
        const date = adapter.fromFields(createFields(99, 0, 5));

        expect(date.getFullYear()).toBe(99);
        expect(adapter.toFields(date)).toEqual(createFields(99, 0, 5));
    });

    describe('when the summer time ends', () => {
        // The clocks of America go back at 02:00 on November 1, 2026: they show 01:00–01:59 twice
        const first = new Date(2026, 10, 1, 1, 30);
        const second = new Date(first.getTime() + 3_600_000);
        const HAS_US_DST = second.getHours() === 1;
        const fields = createFields(2026, 10, 1, 1, 45);

        it.skipIf(!HAS_US_DST)(
            'should give the first of the two times without a previous date',
            () => {
                expect(adapter.fromFields(fields).getTime()).toBe(first.getTime() + 15 * 60_000);
            },
        );

        it.skipIf(!HAS_US_DST)('should give the time with the offset of the previous date', () => {
            expect(adapter.fromFields(fields, first).getTime()).toBe(first.getTime() + 15 * 60_000);
            expect(adapter.fromFields(fields, second).getTime()).toBe(
                second.getTime() + 15 * 60_000,
            );
            // The clock has the time once at the other offset: there is no choice
            expect(adapter.fromFields(createFields(2026, 10, 1, 3, 0), first)).toEqual(
                new Date(2026, 10, 1, 3, 0),
            );
            expect(adapter.fromFields(createFields(2026, 6, 1, 1, 45), second)).toEqual(
                new Date(2026, 6, 1, 1, 45),
            );
        });
    });

    it('should give the date of the fields whatever the previous date is', () => {
        const fields = createFields(2026, 1, 13, 13, 5, 9);

        expect(adapter.fromFields(fields, new Date(2020, 6, 1))).toEqual(
            new Date(2026, 1, 13, 13, 5, 9),
        );
        expect(adapter.fromFields(fields, new Date(NaN))).toEqual(new Date(2026, 1, 13, 13, 5, 9));
        expect(adapter.fromFields(fields, null)).toEqual(new Date(2026, 1, 13, 13, 5, 9));
    });

    it('should name the days by the digits of the locale, in the Gregorian calendar', () => {
        expect(adapter.getDateNames().slice(0, 3)).toEqual(['1', '2', '3']);
        adapter.setLocale('ar-EG');
        expect(adapter.getDateNames()[12]).toBe('١٣');
        // Persian has its own calendar: the days are still the Gregorian ones
        adapter.setLocale('fa');
        expect(adapter.getDateNames()[12]).toBe('۱۳');
        adapter.setLocale('ja');
        expect(adapter.getDateNames()[12]).toBe('13');
        expect(adapter.getDateNames()).toHaveLength(31);
    });

    it('should write the dates in the Gregorian calendar, with the names and the digits of the locale', () => {
        const date = createFields(2026, 1, 13);
        const format: Intl.DateTimeFormatOptions = {
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
        };

        // Persian and Thai have their own calendars by default: the picker shows the Gregorian one
        adapter.setLocale('fa');
        expect(adapter.format(date, format)).toBe('۲۰۲۶/۲/۱۳');
        expect(adapter.getMonthNames('long')[1]).toBe('فوریه');
        expect(adapter.getYearName(2026)).toBe('۲۰۲۶');
        adapter.setLocale('th');
        expect(adapter.format(date, format)).toBe('13/2/2026');
        // Also a calendar asked by the locale
        adapter.setLocale('en-US-u-ca-buddhist');
        expect(adapter.getYearName(2026)).toBe('2026');

        // And reads them back
        adapter.setLocale('fa');
        expect(adapter.parse('۲۰۲۶/۲/۱۳', format, date)).toEqual(date);
        adapter.setLocale('th');
        expect(adapter.parse('13/2/2026', format, date)).toEqual(date);
    });

    it('should read a date without a time as the local midnight', () => {
        expect(adapter.deserialize('2026-01-05')).toEqual(new Date(2026, 0, 5));
        expect(adapter.deserialize('0099-01-05')).toEqual(
            adapter.fromFields(createFields(99, 0, 5)),
        );
    });

    it('should read a time without an offset as the local time', () => {
        expect(adapter.deserialize('2026-01-05T10:30:00')).toEqual(new Date(2026, 0, 5, 10, 30));
    });

    it('should read a time with an offset at that offset', () => {
        expect(adapter.deserialize('2026-01-05T10:30:00Z')).toEqual(
            new Date(Date.UTC(2026, 0, 5, 10, 30)),
        );
        expect(adapter.deserialize('2026-01-05T10:30:00+03:00')).toEqual(
            new Date(Date.UTC(2026, 0, 5, 7, 30)),
        );
    });

    it('should give null for a string of a date or a time that does not exist', () => {
        // The `Date` constructor reads February 31 as March 3
        for (const value of [
            '2026-02-31',
            '2026-02-30T10:30:00',
            '2026-04-31T10:30:00Z',
            '2025-02-29T10:30:00+03:00',
            '2026-01-05T24:00:00',
            '2026-01-05T10:60:00',
        ]) {
            expect(adapter.deserialize(value)).toBeNull();
        }
        expect(adapter.deserialize('2024-02-29')).toEqual(new Date(2024, 1, 29));
        expect(adapter.deserialize('2026-01-31T23:59:59Z')).toEqual(
            new Date(Date.UTC(2026, 0, 31, 23, 59, 59)),
        );
    });

    // es-AR has the 12-hour clock, and writes no AM or PM in a time with the seconds
    const WRITES_NO_DAY_PERIOD = !new Intl.DateTimeFormat('es-AR', {
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
    })
        .formatToParts(0)
        .some(part => part.type === 'dayPeriod');

    it.skipIf(!WRITES_NO_DAY_PERIOD)(
        'should write the hour of the day when the locale writes no AM or PM',
        () => {
            const time = createFields(2026, 1, 13, 13, 5, 9);
            const format: Intl.DateTimeFormatOptions = {
                hour: 'numeric',
                minute: 'numeric',
                second: 'numeric',
            };
            adapter.setLocale('es-AR');

            expect(adapter.format(time, format)).toBe('13:05:09');
            expect(adapter.parse('13:05:09', format, time)).toEqual(time);
            expect(adapter.parse('01:05:09', format, time)).toEqual(
                createFields(2026, 1, 13, 1, 5, 9),
            );
        },
    );

    it('should give a valid date as it is, and null for what is not a date', () => {
        const date = new Date(2026, 0, 5);

        expect(adapter.deserialize(date)).toBe(date);
        expect(adapter.deserialize(new Date(NaN))).toBeNull();
        expect(adapter.deserialize('')).toBeNull();
        expect(adapter.deserialize('2026-13-01')).toBeNull();
        expect(adapter.deserialize('1/5/2026')).toBeNull();
        expect(adapter.deserialize(0)).toBeNull();
        expect(adapter.deserialize(null)).toBeNull();
        expect(adapter.deserialize(undefined)).toBeNull();
    });
});
