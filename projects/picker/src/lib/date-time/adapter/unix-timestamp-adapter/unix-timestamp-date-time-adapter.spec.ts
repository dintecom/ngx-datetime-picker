import { TestBed } from '@angular/core/testing';
import { OWL_DATE_TIME_LOCALE } from '../date-time-adapter';
import { NativeDateTimeAdapter } from '../native-date-time-adapter';
import { UnixTimestampDateTimeAdapter } from './unix-timestamp-date-time-adapter';
import { isDateSelectable } from '../../date-time-base';

describe('UnixTimestampDateTimeAdapter', () => {
    let adapter: UnixTimestampDateTimeAdapter;
    let native: NativeDateTimeAdapter;
    const date = new Date(2020, 0, 31, 13, 5, 9);
    const time = date.getTime();

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                NativeDateTimeAdapter,
                UnixTimestampDateTimeAdapter,
                { provide: OWL_DATE_TIME_LOCALE, useValue: 'en-US' }
            ]
        });
        adapter = TestBed.inject(UnixTimestampDateTimeAdapter);
        native = TestBed.inject(NativeDateTimeAdapter);
    });

    it('should read the fields of a timestamp', () => {
        expect(adapter.getYear(time)).toBe(2020);
        expect(adapter.getMonth(time)).toBe(0);
        expect(adapter.getDate(time)).toBe(31);
        expect(adapter.getDay(time)).toBe(date.getDay());
        expect(adapter.getHours(time)).toBe(13);
        expect(adapter.getMinutes(time)).toBe(5);
        expect(adapter.getSeconds(time)).toBe(9);
        expect(adapter.getTime(time)).toBe(time);
        expect(adapter.getNumDaysInMonth(time)).toBe(31);
    });

    it('should create and change the dates like the native adapter', () => {
        expect(adapter.createDate(2020, 0, 31, 13, 5, 9)).toBe(time);
        expect(adapter.addCalendarDays(time, 1)).toBe(native.addCalendarDays(date, 1).getTime());
        // January 31 + 1 month is the last day of February
        expect(adapter.addCalendarMonths(time, 1)).toBe(new Date(2020, 1, 29, 13, 5, 9).getTime());
        expect(adapter.addCalendarYears(time, 1)).toBe(new Date(2021, 0, 31, 13, 5, 9).getTime());
        expect(adapter.setHours(time, 1)).toBe(new Date(2020, 0, 31, 1, 5, 9).getTime());
        expect(adapter.setMinutes(time, 1)).toBe(new Date(2020, 0, 31, 13, 1, 9).getTime());
        expect(adapter.setSeconds(time, 1)).toBe(new Date(2020, 0, 31, 13, 5, 1).getTime());
    });

    it('should compare the dates', () => {
        const nextDay = new Date(2020, 1, 1, 0, 0, 0).getTime();
        expect(adapter.differenceInCalendarDays(nextDay, time)).toBe(1);
        expect(adapter.differenceInCalendarDays(NaN, time)).toBeNull();
        expect(adapter.isSameDay(time, new Date(2020, 0, 31, 23, 59, 59).getTime())).toBe(true);
        expect(adapter.isSameDay(time, nextDay)).toBe(false);
        expect(adapter.isEqual(time, time)).toBe(true);
        expect(adapter.compare(time, nextDay)).toBe(-1);
    });

    it('should tell the valid timestamps', () => {
        expect(adapter.isValid(0)).toBe(true);
        expect(adapter.isValid(time)).toBe(true);
        expect(adapter.isValid(NaN)).toBe(false);
        expect(adapter.isValid(null as unknown as number)).toBe(false);
        expect(adapter.isDateInstance(time)).toBe(true);
        expect(adapter.isDateInstance(date)).toBe(false);
        expect(adapter.getValidDateOrNull(NaN)).toBeNull();
        expect(adapter.getValidDateOrNull(time)).toBe(time);
    });

    it('should format and name like the native adapter', () => {
        const format: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'numeric', day: 'numeric' };
        expect(adapter.format(time, format)).toBe('1/31/2020');
        expect(adapter.format(time, format)).toBe(native.format(date, format));
        expect(adapter.getYearName(time)).toBe('2020');
        expect(adapter.getMonthNames('long')).toEqual(native.getMonthNames('long'));
        expect(adapter.getDayOfWeekNames('short')).toEqual(native.getDayOfWeekNames('short'));
        expect(adapter.getDateNames()).toEqual(native.getDateNames());
        expect(() => adapter.format(NaN, format)).toThrow(/Cannot format invalid date/);
    });

    it('should follow the locale', () => {
        const locales: string[] = [];
        adapter.localeChanges.subscribe(locale => locales.push(locale));

        adapter.setLocale('fr');

        expect(locales).toEqual(['fr']);
        expect(adapter.getLocale()).toBe('fr');
        expect(adapter.getMonthNames('long')[0]).toBe('janvier');
    });

    it('should parse', () => {
        const format: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'numeric', day: 'numeric' };
        expect(adapter.parse(time, null)).toBe(time);
        expect(adapter.parse('', null)).toBeNull();
        expect(adapter.parse('2020-01-31T13:05:09', null)).toBe(time);
        expect(adapter.parseStrict('1/31/2020', format)).toBe(new Date(2020, 0, 31).getTime());
        expect(adapter.parseStrict('', format)).toBeNull();
        expect(adapter.parseStrict('31.01.2020', format)).toBeNaN();
    });

    it('should take the timestamp 0 as a date', () => {
        expect(adapter.clampDate(-1000, 0, null)).toBe(0);
        expect(adapter.clampDate(1000, null, 0)).toBe(0);
        expect(adapter.getValidDateOrNull(0)).toBe(0);
        expect(adapter.deserialize(0)).toBe(0);
        expect(isDateSelectable(adapter, 0, null, null, null)).toBe(true);
        expect(isDateSelectable(adapter, -1000, null, 0, null)).toBe(false);
    });

    it('should add the seconds as the time that passes', () => {
        expect(adapter.addSeconds(time, -3600)).toBe(time - 3_600_000);
    });

    it('should take undefined as no date', () => {
        expect(adapter.deserialize(undefined)).toBeNull();
        expect(adapter.getValidDateOrNull(undefined)).toBeNull();
        expect(adapter.isEqual(0, undefined as unknown as null)).toBe(false);
        expect(adapter.isEqual(undefined as unknown as null, undefined as unknown as null)).toBe(false);
        expect(adapter.isSameDay(0, undefined as unknown as null)).toBe(false);
        expect(adapter.clampDate(1000, undefined, undefined)).toBe(1000);
    });
});
