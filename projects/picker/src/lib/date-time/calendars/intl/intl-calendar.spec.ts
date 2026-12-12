import { TestBed } from '@angular/core/testing';
import { addDays, createFields, NgxDateTimeFields, toUtcTime } from '../../../utils/date-fields';
import { DateTimeCalendar } from '../date-time-calendar';
import { provideNgxIntlCalendar } from './provide-intl-calendar';

/** The day, the month and the year as Intl writes them in the calendar */
function intlParts(calendar: string, fields: NgxDateTimeFields): Record<string, string> {
    const parts = new Intl.DateTimeFormat('en-US', {
        calendar,
        numberingSystem: 'latn',
        timeZone: 'UTC',
        era: 'short',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    }).formatToParts(toUtcTime(fields));
    return Object.fromEntries(parts.map(part => [part.type, part.value]));
}

describe('IntlCalendar', () => {
    function calendarOf(id: string): DateTimeCalendar {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ providers: provideNgxIntlCalendar(id) });
        return TestBed.inject(DateTimeCalendar);
    }

    const CALENDARS = [
        'persian',
        'islamic-umalqura',
        'islamic-civil',
        'hebrew',
        'chinese',
        'dangi',
        'coptic',
        'ethiopic',
        'indian',
        'buddhist',
        'roc',
        'japanese',
    ];

    it('should give the days that Intl writes and read them back', () => {
        for (const id of CALENDARS) {
            const calendar = calendarOf(id);
            // A day of every 29 from 1990 to 2050: every day of the month and every month comes
            for (let day = 0; day < 22_000; day += 29) {
                const fields = addDays(createFields(1990, 0, 1), day);
                const date = calendar.toCalendarDate(fields);
                expect(String(date.date), `${id} ${JSON.stringify(fields)}`).toBe(
                    intlParts(id, fields)['day'],
                );
                expect(calendar.fromCalendarDate(date), `${id} ${JSON.stringify(date)}`).toEqual(
                    fields,
                );
                expect(date.date).toBeLessThanOrEqual(
                    calendar.getDaysInMonth(date.year, date.month),
                );
            }
        }
    });

    it('should give the years and the months of the calendars', () => {
        // 1405 starts on March 21, 2026
        expect(calendarOf('persian').toCalendarDate(createFields(2026, 2, 21))).toEqual({
            year: 1405,
            month: 0,
            date: 1,
        });

        // 5784 is a leap year of 13 months, 5785 a common one
        const hebrew = calendarOf('hebrew');
        expect(hebrew.getMonthsInYear(5784)).toBe(13);
        expect(hebrew.getMonthsInYear(5785)).toBe(12);
        // Tishri 1, 5785 is October 3, 2024
        expect(hebrew.toCalendarDate(createFields(2024, 9, 3))).toEqual({
            year: 5785,
            month: 0,
            date: 1,
        });

        // 2023 of the Chinese calendar has a leap second month: 13 months
        const chinese = calendarOf('chinese');
        expect(chinese.getMonthsInYear(2023)).toBe(13);
        expect(chinese.getMonthsInYear(2024)).toBe(12);

        // The 13th month of the Coptic calendar has 5 days, 6 in a leap year
        const coptic = calendarOf('coptic');
        expect(coptic.getMonthsInYear(1742)).toBe(13);
        expect(coptic.getDaysInMonth(1742, 12)).toBe(5);
        expect(coptic.getDaysInMonth(1739, 12)).toBe(6);

        // The Japanese year is the Gregorian one, the era is a name
        expect(calendarOf('japanese').toCalendarDate(createFields(2019, 4, 1))).toEqual({
            year: 2019,
            month: 4,
            date: 1,
        });
        // The years of the Republic of China before 1912 count back
        expect(calendarOf('roc').toCalendarDate(createFields(1911, 5, 1)).year).toBe(0);
        expect(calendarOf('roc').toCalendarDate(createFields(2026, 0, 1)).year).toBe(115);
    });

    it('should move a month of a leap year to the month of its name in another year', () => {
        const hebrew = calendarOf('hebrew');
        // Adar I and Adar II of 5784 are Adar in 5785
        const adar1 = hebrew.fromCalendarDate({ year: 5784, month: 5, date: 6 });
        const adar2 = hebrew.fromCalendarDate({ year: 5784, month: 6, date: 6 });
        expect(intlParts('hebrew', adar1)['month']).toBe('Adar I');
        expect(intlParts('hebrew', adar2)['month']).toBe('Adar II');
        expect(intlParts('hebrew', hebrew.addYears(adar1, 1))['month']).toBe('Adar');
        expect(intlParts('hebrew', hebrew.addYears(adar2, 1))['month']).toBe('Adar');
        // Nisan stays Nisan, though it is the 8th month of 5784 and the 7th one of 5785
        const nisan = hebrew.fromCalendarDate({ year: 5784, month: 7, date: 1 });
        expect(intlParts('hebrew', hebrew.addYears(nisan, 1))['month']).toBe('Nisan');
        // Adar of 5785 is Adar II in 5784, the month of the holidays of Adar in a leap year
        const adar = hebrew.fromCalendarDate({ year: 5785, month: 5, date: 6 });
        expect(intlParts('hebrew', adar)['month']).toBe('Adar');
        expect(intlParts('hebrew', hebrew.addYears(adar, -1))['month']).toBe('Adar II');

        // The leap second month of 2023 of the Chinese calendar is the second month in 2024
        const chinese = calendarOf('chinese');
        const leap = chinese.fromCalendarDate({ year: 2023, month: 2, date: 4 });
        expect(intlParts('chinese', leap)['month']).toBe('Second Monthbis');
        expect(intlParts('chinese', chinese.addYears(leap, 1))['month']).toBe('Second Month');
        // The second month of 2024 is the second month in 2023, not its leap one
        const second = chinese.fromCalendarDate({ year: 2024, month: 1, date: 4 });
        expect(intlParts('chinese', second)['month']).toBe('Second Month');
        expect(intlParts('chinese', chinese.addYears(second, -1))['month']).toBe('Second Month');
    });

    it('should support the week numbers in the calendars whose year is the Gregorian one, from January 1', () => {
        for (const id of ['gregory', ...CALENDARS]) {
            const calendar = calendarOf(id);
            const startsOnJanuary1 = [2000, 2001].every(year => {
                const { month, date } = calendar.toCalendarDate(createFields(year, 0, 1));
                return month === 0 && date === 1;
            });
            expect(calendar.supportsWeekNumbers(), id).toBe(startsOnJanuary1);
        }
    });

    it('should count the years of the Amete Alem era of the Ethiopic calendar on to the ones after it', () => {
        const ethiopic = calendarOf('ethiopic');
        // Meskerem 1 of the year 1 is August 27, 8, the day before is Pagumen 5, 5500 AA: the year 0
        expect(intlParts('ethiopic', createFields(8, 7, 26))).toMatchObject({
            year: '5500',
            era: 'AA',
        });
        expect(ethiopic.toCalendarDate(createFields(8, 7, 27))).toEqual({
            year: 1,
            month: 0,
            date: 1,
        });
        expect(ethiopic.toCalendarDate(createFields(8, 7, 26))).toEqual({
            year: 0,
            month: 12,
            date: 5,
        });
        expect(ethiopic.startOfYear(0)).toEqual(createFields(7, 7, 28));
        expect(ethiopic.addYears(createFields(8, 7, 27), -1)).toEqual(createFields(7, 7, 28));
    });

    it('should move by the months of the calendar, over the years too', () => {
        const persian = calendarOf('persian');
        // Esfand 30, 1403 (a leap year) and a month: Farvardin 30, 1404
        const date = persian.fromCalendarDate({ year: 1403, month: 11, date: 30 });
        expect(persian.toCalendarDate(persian.addMonths(date, 1))).toEqual({
            year: 1404,
            month: 0,
            date: 30,
        });
        // Farvardin 31, 1404 and 11 months: the last day of Esfand of the common year 1404
        const farvardin31 = persian.fromCalendarDate({ year: 1404, month: 0, date: 31 });
        expect(persian.toCalendarDate(persian.addMonths(farvardin31, 11))).toEqual({
            year: 1404,
            month: 11,
            date: 29,
        });
        // The time stays
        const withTime = createFields(2026, 2, 21, 9, 30, 15);
        expect(persian.addMonths(withTime, 1)).toEqual(createFields(2026, 3, 21, 9, 30, 15));
    });

    describe('the id', () => {
        afterEach(() => vi.restoreAllMocks());

        it('should be the canonical one of Intl', () => {
            expect(calendarOf('islamicc').id).toBe('islamic-civil');
            expect(calendarOf('ISLAMIC-CIVIL').id).toBe('islamic-civil');
            expect(calendarOf('ethiopic-amete-alem').id).toBe('ethioaa');
            expect(calendarOf('iso8601').id).toBe('gregory');
            expect(calendarOf('islamicc').toCalendarDate(createFields(2026, 2, 21))).toEqual(
                calendarOf('islamic-civil').toCalendarDate(createFields(2026, 2, 21)),
            );
        });

        it('should be the Gregorian calendar for an id that Intl has not, with one warning', () => {
            const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
            // Not an id of a calendar for Intl.DateTimeFormat, which throws a RangeError, and an unknown one.
            // The test files share the page, the warning is once per id in it: ids no other test takes
            for (const id of ['ethiopian', 'foo']) {
                const calendar = calendarOf(id);
                expect(calendar.id).toBe('gregory');
                expect(calendar.toCalendarDate(createFields(2026, 2, 21))).toEqual({
                    year: 2026,
                    month: 2,
                    date: 21,
                });
                expect(calendarOf(id).id).toBe('gregory');
            }
            expect(warn).toHaveBeenCalledTimes(2);
            expect(warn).toHaveBeenCalledWith(expect.stringContaining('no calendar "ethiopian"'));
            expect(warn).toHaveBeenCalledWith(expect.stringContaining('no calendar "foo"'));
        });
    });
});
