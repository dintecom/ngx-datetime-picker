import { TestBed } from '@angular/core/testing';
import { createFields } from '../../../utils/date-fields';
import { NGX_DATE_TIME_LOCALE } from '../date-time-adapter';
import { NativeDateAdapter } from '../native-date/native-date-adapter';
import { UnixTimestampAdapter } from './unix-timestamp-adapter';

describe('UnixTimestampAdapter', () => {
    let adapter: UnixTimestampAdapter;
    let native: NativeDateAdapter;
    const date = new Date(2020, 0, 31, 13, 5, 9);
    const time = date.getTime();
    const fields = createFields(2020, 0, 31, 13, 5, 9);

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                NativeDateAdapter,
                UnixTimestampAdapter,
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
            ],
        });
        adapter = TestBed.inject(UnixTimestampAdapter);
        native = TestBed.inject(NativeDateAdapter);
    });

    it('should give the date and time of a timestamp on the local clock, and the timestamp of them', () => {
        expect(adapter.toFields(time)).toEqual(fields);
        expect(adapter.fromFields(fields)).toBe(time);
        expect(adapter.fromFields(fields, time)).toBe(time);
        expect(adapter.fromFields(fields, null)).toBe(time);
        expect(adapter.toFields(time + 250)).toEqual(native.toFields(new Date(time + 250)));
    });

    it('should format and name like the native adapter', () => {
        const format: Intl.DateTimeFormatOptions = {
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
        };
        expect(adapter.format(adapter.toFields(time), format)).toBe('1/31/2020');
        expect(adapter.getYearName(2020)).toBe('2020');
        expect(adapter.getMonthNames('long')).toEqual(native.getMonthNames('long'));
        expect(adapter.getDayOfWeekNames('short')).toEqual(native.getDayOfWeekNames('short'));
        expect(adapter.getDateNames()).toEqual(native.getDateNames());
    });

    it('should follow the locale', () => {
        const locales: string[] = [];
        adapter.localeChanges.subscribe(locale => locales.push(locale));

        adapter.setLocale('fr');

        expect(locales).toEqual(['fr']);
        expect(adapter.getLocale()).toBe('fr');
        expect(adapter.getMonthNames('long')[0]).toBe('janvier');
    });

    it('should read a typed text', () => {
        const format: Intl.DateTimeFormatOptions = {
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
        };
        expect(adapter.parse('1/31/2020', format, fields)).toEqual(createFields(2020, 0, 31));
        expect(adapter.parse('31.01.2020', format, fields)).toBeNull();
        expect(adapter.parse('2020-01-31T13:05:09', format, fields)).toBeNull();
    });

    it('should take the timestamp 0 as a date', () => {
        expect(adapter.deserialize(0)).toBe(0);
        expect(adapter.fromFields(adapter.toFields(0))).toBe(0);
    });

    it('should take only a timestamp as a date', () => {
        expect(adapter.deserialize(time)).toBe(time);
        expect(adapter.deserialize(undefined)).toBeNull();
        expect(adapter.deserialize(null)).toBeNull();
        expect(adapter.deserialize(NaN)).toBeNull();
        expect(adapter.deserialize(Infinity)).toBeNull();
        expect(adapter.deserialize(date)).toBeNull();
        expect(adapter.deserialize('1580472309000')).toBeNull();
        expect(adapter.deserialize('2020-01-31')).toBeNull();
    });
});
