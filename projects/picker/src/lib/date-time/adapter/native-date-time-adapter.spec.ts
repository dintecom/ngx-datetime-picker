import { TestBed } from '@angular/core/testing';
import { OWL_DATE_TIME_LOCALE } from './date-time-adapter';
import { NativeDateTimeAdapter } from './native-date-time-adapter';

describe('NativeDateTimeAdapter', () => {
    let adapter: NativeDateTimeAdapter;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [NativeDateTimeAdapter, { provide: OWL_DATE_TIME_LOCALE, useValue: 'en-US' }]
        });
        adapter = TestBed.inject(NativeDateTimeAdapter);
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
        const date = new Date(2026, 1, 13);
        const format: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'numeric', day: 'numeric' };

        // Persian and Thai have their own calendars by default: the picker shows the Gregorian one
        adapter.setLocale('fa');
        expect(adapter.format(date, format)).toBe('۲۰۲۶/۲/۱۳');
        expect(adapter.getMonthNames('long')[1]).toBe('فوریه');
        expect(adapter.getYearName(date)).toBe('۲۰۲۶');
        adapter.setLocale('th');
        expect(adapter.format(date, format)).toBe('13/2/2026');
        // Also a calendar asked by the locale
        adapter.setLocale('en-US-u-ca-buddhist');
        expect(adapter.getYearName(date)).toBe('2026');

        // And reads them back
        adapter.setLocale('fa');
        expect(adapter.parseStrict('۲۰۲۶/۲/۱۳', format)).toEqual(date);
        adapter.setLocale('th');
        expect(adapter.parseStrict('13/2/2026', format)).toEqual(date);
    });

    it('should add the seconds as the time that passes', () => {
        const date = new Date(2026, 2, 8, 3, 15, 0);
        expect(adapter.addSeconds(date, -3600).getTime()).toBe(date.getTime() - 3_600_000);
        expect(adapter.addSeconds(date, 90).getTime()).toBe(date.getTime() + 90_000);
        // A copy: the given date stays
        expect(date).toEqual(new Date(2026, 2, 8, 3, 15, 0));
    });

    it('should read a date without a time as the local midnight', () => {
        expect(adapter.deserialize('2026-01-05')).toEqual(new Date(2026, 0, 5));
        expect(adapter.deserialize('0099-01-05')).toEqual(adapter.createDate(99, 0, 5));
    });

    it('should read a time without an offset as the local time', () => {
        expect(adapter.deserialize('2026-01-05T10:30:00')).toEqual(new Date(2026, 0, 5, 10, 30));
    });

    it('should read a time with an offset at that offset', () => {
        expect(adapter.deserialize('2026-01-05T10:30:00Z')).toEqual(new Date(Date.UTC(2026, 0, 5, 10, 30)));
        expect(adapter.deserialize('2026-01-05T10:30:00+03:00')).toEqual(new Date(Date.UTC(2026, 0, 5, 7, 30)));
    });

    it('should give null for an empty string and an invalid date for other text', () => {
        expect(adapter.deserialize('')).toBeNull();
        expect(adapter.isValid(adapter.deserialize('2026-13-01')!)).toBe(false);
        expect(adapter.isValid(adapter.deserialize('1/5/2026')!)).toBe(false);
    });
});
