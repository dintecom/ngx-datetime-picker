import { TestBed } from '@angular/core/testing';
import { addDays, createFields, NgxDateTimeFields, withTimeOf } from '../../../utils/date-fields';
import { DateTimeAdapter, NGX_DATE_TIME_LOCALE } from '../../adapters/date-time-adapter';
import { NGX_INTL_FORMATS } from '../../adapters/intl-format';
import { provideNgxNativeDateAdapter } from '../../adapters/native-date/provide-native-date-adapter';
import { DateTimeCalendar } from '../date-time-calendar';
import { provideNgxIntlCalendar } from './provide-intl-calendar';

/** The locales and their calendars: the names, the digits and the eras of the texts */
const LOCALES: [string, string][] = [
    ['en-US', 'persian'],
    ['fa', 'persian'],
    ['ar-SA', 'islamic-umalqura'],
    ['ar', 'islamic-civil'],
    ['he', 'hebrew'],
    ['en-US', 'hebrew'],
    ['zh-CN', 'chinese'],
    ['en-US', 'chinese'],
    ['ko', 'dangi'],
    ['ja-JP', 'japanese'],
    ['th', 'buddhist'],
    ['zh-TW', 'roc'],
    ['am', 'ethiopic'],
    ['ar-EG', 'coptic'],
    ['hi', 'indian'],
];

describe('IntlDateTimeAdapter in another calendar', () => {
    function create(
        locale: string,
        calendarId: string,
    ): { adapter: DateTimeAdapter<Date>; calendar: DateTimeCalendar } {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            providers: [
                provideNgxNativeDateAdapter(),
                provideNgxIntlCalendar(calendarId),
                { provide: NGX_DATE_TIME_LOCALE, useValue: locale },
            ],
        });
        return {
            adapter: TestBed.inject(DateTimeAdapter),
            calendar: TestBed.inject(DateTimeCalendar),
        };
    }

    it('should read back the texts that it writes', () => {
        const base = createFields(2001, 6, 4, 22, 11, 7);
        for (const [locale, calendarId] of LOCALES) {
            const { adapter, calendar } = create(locale, calendarId);
            const read = (fields: NgxDateTimeFields, format: Intl.DateTimeFormatOptions) => {
                const text = adapter.format(fields, format, calendar);
                return { text, fields: adapter.parse(text, format, base, calendar) };
            };
            // A day of every 97 from 1950 to 2070, at a time of the afternoon
            for (let day = 0; day < 44_000; day += 97) {
                const date = addDays(createFields(1950, 0, 1, 15, 42, 0), day);
                const what = `${locale} ${calendarId} ${JSON.stringify(date)}`;

                const dateTime = read(date, NGX_INTL_FORMATS.dateTimePickerInput);
                expect(dateTime.fields, `${what} ${dateTime.text}`).toEqual(date);

                const dateOnly = read(date, NGX_INTL_FORMATS.datePickerInput);
                expect(dateOnly.fields, `${what} ${dateOnly.text}`).toEqual(
                    withTimeOf(date, createFields(0, 0, 1)),
                );

                // A month is its first day, a year its first day: the ones of the calendar
                const month = read(date, NGX_INTL_FORMATS.monthPickerInput!);
                expect(month.fields, `${what} ${month.text}`).toEqual(calendar.startOfMonth(date));
                const year = read(date, NGX_INTL_FORMATS.yearPickerInput!);
                expect(year.fields, `${what} ${year.text}`).toEqual(
                    calendar.startOfYear(calendar.toCalendarDate(date).year),
                );

                // A time keeps the date of the base
                const time = read(date, { ...NGX_INTL_FORMATS.timePickerInput, second: 'numeric' });
                expect(time.fields, `${what} ${time.text}`).toEqual(withTimeOf(base, date));
            }
        }
    });

    it('should name the months of the year of the calendar and its years', () => {
        const { adapter, calendar } = create('en-US', 'hebrew');
        expect(adapter.getMonthNames('long', 5784, calendar)).toContain('Adar II');
        expect(adapter.getMonthNames('long', 5784, calendar).length).toBe(13);
        expect(adapter.getMonthNames('long', 5785, calendar)).toContain('Adar');
        expect(adapter.getYearName(5785, calendar)).toBe('5785');

        const japanese = create('ja-JP', 'japanese');
        expect(japanese.adapter.getYearName(2026, japanese.calendar)).toBe('令和8年');
    });

    it('should take any year of the calendar, a 2-digit year in the hundred around the current one', () => {
        const { adapter, calendar } = create('en-US', 'persian');
        expect(adapter.getYearRange(NGX_INTL_FORMATS.datePickerInput, calendar)).toBeNull();
        const current = calendar.toCalendarDate(adapter.toFields(adapter.now())).year;
        expect(
            adapter.getYearRange({ year: '2-digit', month: 'numeric', day: 'numeric' }, calendar),
        ).toEqual([current - 49, current + 50]);
    });

    it('should read a 2-digit Japanese year by its era', () => {
        const format: Intl.DateTimeFormatOptions = {
            year: '2-digit',
            month: 'numeric',
            day: 'numeric',
        };
        const date = createFields(2026, 11, 11);
        for (const locale of ['ja-JP', 'en-US']) {
            const { adapter, calendar } = create(locale, 'japanese');
            const text = adapter.format(date, format, calendar);
            expect(
                adapter.parse(text, format, createFields(2026, 0, 1), calendar),
                `${locale} ${text}`,
            ).toEqual(date);
            // The era tells the century: any year
            expect(adapter.getYearRange(format, calendar)).toBeNull();
        }
    });

    it('should read a year of the Amete Alem era of the Ethiopic calendar', () => {
        const { adapter, calendar } = create('en-US', 'ethiopic');
        // Pagumen 5, 5500 AA and the next day, Meskerem 1, 1 AM
        for (const date of [createFields(8, 7, 26), createFields(8, 7, 27)]) {
            const text = adapter.format(date, NGX_INTL_FORMATS.datePickerInput, calendar);
            const base = createFields(2026, 0, 1);
            expect(
                adapter.parse(text, NGX_INTL_FORMATS.datePickerInput, base, calendar),
                text,
            ).toEqual(date);
        }
    });

    it('should read no text of another format', () => {
        const { adapter, calendar } = create('en-US', 'persian');
        const base = createFields(2026, 0, 1);
        expect(
            adapter.parse('31/31/1405 AP', NGX_INTL_FORMATS.datePickerInput, base, calendar),
        ).toBeNull();
        expect(adapter.parse('hello', NGX_INTL_FORMATS.datePickerInput, base, calendar)).toBeNull();
        // Farvardin has 31 days, Esfand of 1404 29
        expect(
            adapter.parse('1/31/1405 AP', NGX_INTL_FORMATS.datePickerInput, base, calendar),
        ).not.toBeNull();
        expect(
            adapter.parse('12/30/1404 AP', NGX_INTL_FORMATS.datePickerInput, base, calendar),
        ).toBeNull();
    });
});
