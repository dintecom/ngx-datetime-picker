import { TestBed } from '@angular/core/testing';
import { parseIntlFormat } from './intl-text';
import { NativeDateAdapter } from './native-date/native-date-adapter';

describe('parseIntlFormat', () => {
    const FULL: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
    };
    const DATE: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
    };
    const TIME: Intl.DateTimeFormatOptions = {
        hour: 'numeric',
        minute: 'numeric',
    };
    const BASE = new Date(2020, 4, 17, 8, 30, 45);

    // The formatter as the adapters create it
    function createFormatter(
        locale: string,
        format: Intl.DateTimeFormatOptions,
    ): Intl.DateTimeFormat {
        return new Intl.DateTimeFormat(locale, { ...format, calendar: 'gregory', timeZone: 'utc' });
    }

    // The date that the native adapter makes of the typed fields, null for a text it does not take
    function parse(
        text: string,
        locale: string,
        format: Intl.DateTimeFormatOptions,
        base = BASE,
    ): Date | null {
        const adapter = TestBed.runInInjectionContext(() => new NativeDateAdapter());
        adapter.setLocale(locale);
        // The current year of the adapter is the one of the base date, in any year the specs run
        vi.spyOn(adapter, 'now').mockReturnValue(base);
        const fields = adapter.parse(text, format, adapter.toFields(base));
        return fields ? adapter.fromFields(fields) : null;
    }

    it('should return the typed fields only', () => {
        const fieldsOf = (text: string, format: Intl.DateTimeFormatOptions) =>
            parseIntlFormat(text, createFormatter('en-US', format), BASE.getFullYear());

        expect(fieldsOf('9/2026', { year: 'numeric', month: 'numeric' })).toEqual({
            year: 2026,
            month: 8,
        });
        expect(fieldsOf('1:05 PM', TIME)).toEqual({ hours: 13, minutes: 5 });
        expect(fieldsOf('2/31/2026', DATE)).toEqual({ year: 2026, month: 1, date: 31 });
        expect(fieldsOf('2/31', DATE)).toBeNull();
    });

    it('should read the day and the month in the order of the locale', () => {
        expect(parse('1/2/2026', 'en-US', DATE)).toEqual(new Date(2026, 0, 2));
        expect(parse('01/02/2026', 'en-GB', DATE)).toEqual(new Date(2026, 1, 1));
        expect(parse('01.02.2026', 'ru-RU', DATE)).toEqual(new Date(2026, 1, 1));
        expect(parse('13.02.2026', 'ru-RU', DATE)).toEqual(new Date(2026, 1, 13));
        expect(parse('2026/2/13', 'ja-JP', DATE)).toEqual(new Date(2026, 1, 13));
    });

    it('should parse back the text that Intl formats', () => {
        const expected = new Date(2026, 1, 13, 13, 5);
        const utc = Date.UTC(2026, 1, 13, 13, 5);
        for (const locale of [
            'en-US',
            'en-GB',
            'ru-RU',
            'de-DE',
            'fr-FR',
            'nl-NL',
            'ja-JP',
            'bg-BG',
            'ko-KR',
            'ar-EG',
            'ms-MY',
        ]) {
            const text = createFormatter(locale, FULL).format(utc);
            expect(parse(text, locale, FULL), `${locale}: ${text}`).toEqual(expected);
        }
    });

    it('should require all the digits of the year', () => {
        for (const text of ['1/1/2', '1/1/20', '1/1/202', '1/1/12026']) {
            expect(parse(text, 'en-US', DATE), text).toBeNull();
        }
        // Four digits are a year from 1000: Intl writes 999 without the zero
        expect(parse('1/1/0999', 'en-US', DATE)).toBeNull();
        expect(parse('1/1/1000', 'en-US', DATE)?.getFullYear()).toBe(1000);
    });

    it('should reject the dates that do not exist', () => {
        expect(parse('31.02.2026', 'ru-RU', DATE)).toBeNull();
        expect(parse('29.02.2025', 'ru-RU', DATE)).toBeNull();
        expect(parse('29.02.2024', 'ru-RU', DATE)).toEqual(new Date(2024, 1, 29));
    });

    it('should reject the text in another format', () => {
        for (const text of [
            '',
            'Jan 16 2024',
            '2026-02-13',
            '13.02.2026',
            '13.02.2026 13:05',
            '13.02.2026, 13:05 extra',
        ]) {
            expect(parse(text, 'ru-RU', FULL), text).toBeNull();
        }
    });

    it('should accept any whitespace and no leading zeros', () => {
        const expected = new Date(2026, 1, 13, 9, 5);
        expect(parse('13.2.2026,  9:5', 'ru-RU', FULL)).toEqual(expected);
        expect(parse('13.02.2026,\u00a009:05', 'ru-RU', FULL)).toEqual(expected);
    });

    it('should take the date of a time format from the base date', () => {
        expect(parse('13:05', 'ru-RU', TIME)).toEqual(new Date(2020, 4, 17, 13, 5));
        expect(parse('24:05', 'ru-RU', TIME)).toBeNull();
    });

    it('should start the period of the fields smaller than the typed ones', () => {
        // The base date has every field, none of them may leak into the smaller ones
        const base = new Date(2026, 0, 31, 23, 59, 58, 999);
        const parseAt = (text: string, format: Intl.DateTimeFormatOptions) =>
            parse(text, 'en-US', format, base);

        expect(parseAt('9/2026', { year: 'numeric', month: 'numeric' })).toEqual(
            new Date(2026, 8, 1),
        );
        expect(parseAt('2/2026', { year: 'numeric', month: 'numeric' })).toEqual(
            new Date(2026, 1, 1),
        );
        expect(parseAt('2024', { year: 'numeric' })).toEqual(new Date(2024, 0, 1));
        expect(parseAt('2/13/2026', DATE)).toEqual(new Date(2026, 1, 13));
        expect(parseAt('2/13/2026, 1:05 PM', FULL)).toEqual(new Date(2026, 1, 13, 13, 5));
    });

    it('should take the fields larger than the typed ones from the base date', () => {
        const base = new Date(2026, 0, 31, 23, 59, 58, 999);
        const parseAt = (text: string, format: Intl.DateTimeFormatOptions) =>
            parse(text, 'en-US', format, base);

        expect(parseAt('1:05 PM', TIME)).toEqual(new Date(2026, 0, 31, 13, 5));
        expect(parseAt('2/13', { month: 'numeric', day: 'numeric' })).toEqual(
            new Date(2026, 1, 13),
        );
    });

    it('should read AM and PM', () => {
        const at = (hours: number) => new Date(2020, 4, 17, hours, 5);
        expect(parse('1:05 PM', 'en-US', TIME)).toEqual(at(13));
        expect(parse('1:05 pm', 'en-US', TIME)).toEqual(at(13));
        expect(parse('1:05 p', 'en-US', TIME)).toEqual(at(13));
        expect(parse('1:05 a', 'en-US', TIME)).toEqual(at(1));
        expect(parse('12:05 AM', 'en-US', TIME)).toEqual(at(0));
        expect(parse('12:05 PM', 'en-US', TIME)).toEqual(at(12));
        expect(parse('13:05 PM', 'en-US', TIME)).toBeNull();
        expect(parse('1:05', 'en-US', TIME)).toBeNull();
        expect(parse('오후 1:05', 'ko-KR', TIME)).toEqual(at(13));
    });

    it('should accept the Latin digits for a locale with its own ones', () => {
        expect(parse('13/2/2026', 'ar-EG', DATE)).toEqual(new Date(2026, 1, 13));
    });

    it('should read the month names of the format', () => {
        const format: Intl.DateTimeFormatOptions = {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        };
        expect(parse('Feb 13, 2026', 'en-US', format)).toEqual(new Date(2026, 1, 13));
        expect(parse('feb 13, 2026', 'en-US', format)).toEqual(new Date(2026, 1, 13));
        expect(parse('2/13/2026', 'en-US', format)).toBeNull();
    });

    it('should put a 2-digit year into the century closest to the base date', () => {
        const format: Intl.DateTimeFormatOptions = {
            year: '2-digit',
            month: 'numeric',
            day: 'numeric',
        };
        expect(parse('2/13/26', 'en-US', format)).toEqual(new Date(2026, 1, 13));
        expect(parse('2/13/99', 'en-US', format)).toEqual(new Date(1999, 1, 13));
        expect(parse('2/13/2026', 'en-US', format)).toBeNull();
    });

    it('should reject any text for a formatter of a calendar other than the Gregorian one', () => {
        const buddhist = new Intl.DateTimeFormat('th-TH', { ...DATE, timeZone: 'utc' });
        expect(parseIntlFormat('13/2/2569', buddhist, 2026)).toBeNull();
    });

    it('should read the Gregorian dates of a locale that has another calendar', () => {
        expect(parse('13/2/2026', 'th-TH', DATE)).toEqual(new Date(2026, 1, 13));
        expect(parse('۲۰۲۶/۲/۱۳', 'fa', DATE)).toEqual(new Date(2026, 1, 13));
    });
});
