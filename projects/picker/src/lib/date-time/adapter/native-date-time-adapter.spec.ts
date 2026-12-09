import { TestBed } from '@angular/core/testing';
import { OWL_DATE_TIME_LOCALE } from './date-time-adapter';
import { NativeDateTimeAdapter } from './native-date-time-adapter';

describe('NativeDateTimeAdapter deserialize', () => {
    let adapter: NativeDateTimeAdapter;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [NativeDateTimeAdapter, { provide: OWL_DATE_TIME_LOCALE, useValue: 'en-US' }]
        });
        adapter = TestBed.inject(NativeDateTimeAdapter);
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
