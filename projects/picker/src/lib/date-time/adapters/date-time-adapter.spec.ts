import { Component, Injectable, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import {
    dispatchFakeEvent,
    dispatchMouseEvent,
    NGX_DATE_TIME_IMPORTS,
} from '../../../test-helpers';
import {
    completeFields,
    createFields,
    isRealDate,
    NgxDateTimeFields,
} from '../../utils/date-fields';
import { NgxDateTime } from '../date-time';
import { DateTimeAdapter, NGX_DATE_TIME_LOCALE, NgxTimerFormat } from './date-time-adapter';
import { NGX_DATE_TIME_FORMATS, NgxDateTimeFormats } from './date-time-format';
import { IntlDateTimeAdapter } from './intl-date-time-adapter';
import { NGX_INTL_FORMATS } from './intl-format';

/** The offset of the time zone of the adapter of the specs: UTC+05:45, the one of no machine that runs them */
const OFFSET = (5 * 60 + 45) * 60_000;

/**
 * An adapter of the formats of Intl, with its four methods only: the native `Date` on the clock of a time zone
 * that is not the one of the machine.
 */
@Injectable()
class ZonedDateAdapter extends IntlDateTimeAdapter<Date> {
    toFields(date: Date): NgxDateTimeFields {
        const clock = new Date(date.getTime() + OFFSET);
        return createFields(
            clock.getUTCFullYear(),
            clock.getUTCMonth(),
            clock.getUTCDate(),
            clock.getUTCHours(),
            clock.getUTCMinutes(),
            clock.getUTCSeconds(),
        );
    }

    fromFields({ year, month, date, hours, minutes, seconds }: NgxDateTimeFields): Date {
        return new Date(Date.UTC(year, month, date, hours, minutes, seconds) - OFFSET);
    }

    now(): Date {
        return new Date();
    }

    deserialize(value: unknown): Date | null {
        return value instanceof Date && !isNaN(value.getTime()) ? value : null;
    }
}

/** The date of a time on the clock of the time zone of the adapter */
function zoned(
    year: number,
    month: number,
    date: number,
    hours = 0,
    minutes = 0,
    seconds = 0,
): Date {
    return new Date(Date.UTC(year, month, date, hours, minutes, seconds) - OFFSET);
}

@Component({
    template: `
        <input [ngxDateTime]="picker" [formControl]="control" [min]="min" />
        <ngx-date-time #picker />
    `,
    imports: [ReactiveFormsModule, NGX_DATE_TIME_IMPORTS],
})
class ZonedPicker {
    readonly control = new FormControl<Date | null>(zoned(2026, 1, 14, 2, 15));
    min: Date | null = null;
}

/** The letters of the formats of the adapter below, with the field of each and what its number adds to the field */
const LETTERS: Record<string, [keyof NgxDateTimeFields, number]> = {
    YYYY: ['year', 0],
    MM: ['month', 1],
    DD: ['date', 0],
    HH: ['hours', 0],
    mm: ['minutes', 0],
    ss: ['seconds', 0],
};
const LETTERS_REGEX = /YYYY|MM|DD|HH|mm|ss/g;

const TEXT_DATE_FORMATS: NgxDateTimeFormats<string> = {
    dateTimePickerInput: 'YYYY-MM-DD HH:mm',
    datePickerInput: 'YYYY-MM-DD',
    timePickerInput: 'HH:mm',
    monthYearLabel: 'MM/YYYY',
    dateA11yLabel: 'DD.MM.YYYY',
    monthYearA11yLabel: 'MM.YYYY',
};

/**
 * An adapter that has all of its own, as the one of a date library: its dates are texts (2026-02-14T02:15:00),
 * its formats are the letters of the fields, and its names are not the ones of Intl.
 */
@Injectable()
class TextDateAdapter extends DateTimeAdapter<string> {
    toFields(date: string): NgxDateTimeFields {
        const [year, month, day, hours, minutes, seconds] = date.split(/\D/).map(Number);
        return createFields(year, month - 1, day, hours, minutes, seconds);
    }

    fromFields(fields: NgxDateTimeFields): string {
        return this.format(fields, 'YYYY-MM-DDTHH:mm:ss');
    }

    now(): string {
        return '2026-06-15T12:00:00';
    }

    deserialize(value: unknown): string | null {
        return typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(value)
            ? value
            : null;
    }

    format(date: NgxDateTimeFields, displayFormat: string): string {
        return displayFormat.replace(LETTERS_REGEX, letters => {
            const [field, added] = LETTERS[letters];
            return String(date[field] + added).padStart(letters.length, '0');
        });
    }

    parse(text: string, displayFormat: string, base: NgxDateTimeFields): NgxDateTimeFields | null {
        const fields: [keyof NgxDateTimeFields, number][] = [];
        const pattern = displayFormat.replace(LETTERS_REGEX, letters => {
            fields.push(LETTERS[letters]);
            return `(\\d{${letters.length}})`;
        });
        const match = new RegExp(`^${pattern}$`).exec(text);
        if (!match) {
            return null;
        }
        const known = Object.fromEntries(
            fields.map(([field, added], index) => [field, Number(match[index + 1]) - added]),
        );
        const date = completeFields(known, base);
        return isRealDate(date) ? date : null;
    }

    /** The four digits of a year are written with the zeros: the year 999 is 0999 */
    getYearRange(displayFormat: string): [number, number] | null {
        return displayFormat.includes('YYYY') ? [0, 9999] : null;
    }

    getYearName(year: number): string {
        return `Y${year}`;
    }

    getMonthNames(): string[] {
        return Array.from({ length: 12 }, (_, month) => `M${month + 1}`);
    }

    getDayOfWeekNames(): string[] {
        return ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    }

    getDateNames(): string[] {
        return Array.from({ length: 31 }, (_, day) => `d${day + 1}`);
    }

    override getTimerFormat(displayFormat: string, timer: NgxTimerFormat): string {
        return timer.seconds && !displayFormat.includes('ss')
            ? displayFormat.replace('mm', 'mm:ss')
            : displayFormat;
    }

    /** HH is the 24-hour clock */
    override getFormatHour12(displayFormat: string): boolean | null {
        return displayFormat.includes('HH') ? false : null;
    }
}

@Component({
    template: `
        <input [ngxDateTime]="picker" [formControl]="control" />
        <ngx-date-time #picker [showSecondsTimer]="seconds()" />
    `,
    imports: [ReactiveFormsModule, NGX_DATE_TIME_IMPORTS],
})
class TextDatePicker {
    readonly control = new FormControl<string | null>('2026-02-14T02:15:00');
    readonly seconds = signal(false);
}

describe('DateTimeAdapter of its own formats and names', () => {
    let fixture: ComponentFixture<TextDatePicker>;
    let input: HTMLInputElement;
    let control: FormControl<string | null>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                { provide: DateTimeAdapter, useClass: TextDateAdapter },
                { provide: NGX_DATE_TIME_FORMATS, useValue: TEXT_DATE_FORMATS },
            ],
        });
        fixture = TestBed.createComponent(TextDatePicker);
        fixture.detectChanges();
        input = fixture.nativeElement.querySelector('input');
        control = fixture.componentInstance.control;
    });

    function type(text: string): void {
        input.value = text;
        dispatchFakeEvent(input, 'input');
    }

    async function open(): Promise<void> {
        fixture.debugElement.query(By.directive(NgxDateTime)).componentInstance.open();
        fixture.detectChanges();
        await fixture.whenStable();
    }

    it('should show the value in the format of the adapter', () => {
        expect(input.value).toBe('2026-02-14 02:15');
    });

    it('should read the typed text by the adapter, and no text of Intl', () => {
        type('2026-02-15 23:30');
        expect(control.value).toBe('2026-02-15T23:30:00');

        type('2/15/2026, 11:30 PM');
        expect(control.value).toBeNull();
        expect(control.hasError('ngxDateTimeParse')).toBe(true);
    });

    it('should show and read the seconds of the timer in the format of the adapter', () => {
        fixture.componentInstance.seconds.set(true);
        fixture.detectChanges();
        expect(input.value).toBe('2026-02-14 02:15:00');

        type('2026-02-15 23:30:45');
        expect(control.value).toBe('2026-02-15T23:30:45');
    });

    it('should give the timer the clock of the format of the adapter', async () => {
        // The locale of the specs, en-US, has the 12-hour clock
        await open();
        expect(document.querySelector('.ngx-dt-timer')).not.toBeNull();
        expect(document.querySelector('.ngx-dt-timer-hour12')).toBeNull();
    });

    it('should take the years that the adapter tells', () => {
        // Intl writes the year 999 without the zero, and takes no year before 1000
        control.setValue('0999-12-31T10:00:00');

        expect(control.valid).toBe(true);
        expect(input.value).toBe('0999-12-31 10:00');
        expect(input.getAttribute('min')).toBe('0000-01-01T00:00:00');

        type('0998-01-01 00:00');
        expect(control.value).toBe('0998-01-01T00:00:00');
    });

    it('should show the calendar with the texts and the names of the adapter', async () => {
        await open();
        const text = (selector: string) => document.querySelector(selector)?.textContent?.trim();

        expect(text('.ngx-dt-control-period-button')).toBe('02/2026');
        expect(text('.ngx-dt-weekday')).toBe('Su');
        expect(text('.ngx-dt-calendar-cell-selected')).toBe('d14');
        expect(
            document
                .querySelector('.ngx-dt-calendar-cell-selected')
                ?.closest('[aria-label]')
                ?.getAttribute('aria-label'),
        ).toBe('14.02.2026');
    });

    it('should give the date picked in the calendar as a date of the adapter', async () => {
        await open();

        dispatchMouseEvent(
            document.querySelector('.ngx-dt-calendar-cell[aria-label="20.02.2026"]'),
            'click',
        );
        fixture.detectChanges();
        dispatchMouseEvent(
            document.querySelector('.ngx-dt-container-control-button:last-child'),
            'click',
        );
        fixture.detectChanges();
        await fixture.whenStable();

        expect(control.value).toBe('2026-02-20T02:15:00');
    });
});

describe('IntlDateTimeAdapter', () => {
    let adapter: ZonedDateAdapter;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                { provide: DateTimeAdapter, useClass: ZonedDateAdapter },
                { provide: NGX_DATE_TIME_FORMATS, useValue: NGX_INTL_FORMATS },
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
            ],
        });
        adapter = TestBed.inject(DateTimeAdapter) as ZonedDateAdapter;
    });

    describe('with the four methods of an adapter', () => {
        const FULL = NGX_INTL_FORMATS.dateTimePickerInput;

        it('should take the locale of the application', () => {
            expect(adapter.getLocale()).toBe('en-US');
        });

        it('should write the date and time on the clock with Intl', () => {
            expect(adapter.format(createFields(2026, 1, 14, 2, 15), FULL)).toBe(
                '2/14/2026, 2:15 AM',
            );
            // A year below 100 is not one of the 1900s
            expect(adapter.format(createFields(99, 0, 5), NGX_INTL_FORMATS.datePickerInput)).toBe(
                '1/5/99',
            );
        });

        it('should write the text again in a new locale', () => {
            const texts: string[] = [];
            adapter.localeChanges.subscribe(locale => texts.push(locale));

            adapter.setLocale('ru-RU');

            expect(texts).toEqual(['ru-RU']);
            expect(adapter.format(createFields(2026, 1, 14, 2, 15), FULL)).toBe(
                '14.02.2026, 02:15',
            );
        });

        it('should name the years, the months, the days of the week and of the month', () => {
            expect(adapter.getYearName(2026)).toBe('2026');
            expect(adapter.getMonthNames('short').slice(0, 2)).toEqual(['Jan', 'Feb']);
            expect(adapter.getDayOfWeekNames('long')[0]).toBe('Sunday');
            expect(adapter.getDateNames()).toHaveLength(31);
            adapter.setLocale('ja');
            expect(adapter.getYearName(2026)).toBe('2026年');
        });

        it('should read the text of the display format', () => {
            const base = createFields(2020, 4, 17, 8, 30, 45);

            expect(adapter.parse('2/14/2026, 2:15 AM', FULL, base)).toEqual(
                createFields(2026, 1, 14, 2, 15),
            );
            // A time keeps the date of the base
            expect(adapter.parse('1:05 PM', NGX_INTL_FORMATS.timePickerInput, base)).toEqual(
                createFields(2020, 4, 17, 13, 5),
            );
            expect(adapter.parse('14.02.2026', FULL, base)).toBeNull();
            expect(adapter.parse('2/31/2026, 2:15 AM', FULL, base)).toBeNull();
            expect(adapter.parse('Jan 16 2024 13:05', FULL, base)).toBeNull();
        });

        it('should read no text and take any year for a format of another adapter', () => {
            // The formats come from the injector: nothing but the application keeps them the ones of the adapter
            const format = 'DD.MM.YYYY' as unknown as Intl.DateTimeFormatOptions;

            expect(adapter.parse('14.02.2026', format, createFields(2020, 4, 17))).toBeNull();
            expect(adapter.getYearRange(format)).toBeNull();
        });

        it('should tell the years that a format shows and reads back', () => {
            // The current year of the adapter, in any year the specs run
            vi.spyOn(adapter, 'now').mockReturnValue(zoned(2026, 5, 15));

            expect(adapter.getYearRange(FULL)).toEqual([1000, 9999]);
            expect(adapter.getYearRange({ year: 'numeric' })).toEqual([1000, 9999]);
            expect(adapter.getYearRange({ year: '2-digit', month: 'numeric' })).toEqual([
                1977, 2076,
            ]);
            expect(adapter.getYearRange(NGX_INTL_FORMATS.timePickerInput)).toBeNull();
            expect(adapter.getYearRange({ month: 'long', day: 'numeric' })).toBeNull();
        });

        it('should read a 2-digit year as the year of the hundred around the current one', () => {
            vi.spyOn(adapter, 'now').mockReturnValue(zoned(2026, 5, 15));
            const format: Intl.DateTimeFormatOptions = {
                year: '2-digit',
                month: 'numeric',
                day: 'numeric',
            };
            // The base is far from the current year: it gives the fields that the format lacks only
            const base = createFields(1850, 4, 17);

            expect(adapter.parse('2/13/77', format, base)).toEqual(createFields(1977, 1, 13));
            expect(adapter.parse('2/13/76', format, base)).toEqual(createFields(2076, 1, 13));
            expect(adapter.parse('2/13/26', format, base)).toEqual(createFields(2026, 1, 13));
            // Every year of the range is read back as it is written
            for (const year of [1977, 1999, 2000, 2026, 2076]) {
                const date = createFields(year, 1, 13);
                expect(
                    adapter.parse(adapter.format(date, format), format, base),
                    String(year),
                ).toEqual(date);
            }
        });
    });

    describe('in a picker', () => {
        let fixture: ComponentFixture<ZonedPicker>;

        function createPicker(setup?: (component: ZonedPicker) => void): HTMLInputElement {
            fixture = TestBed.createComponent(ZonedPicker);
            setup?.(fixture.componentInstance);
            fixture.detectChanges();
            return fixture.nativeElement.querySelector('input');
        }

        async function open(): Promise<void> {
            fixture.debugElement.query(By.directive(NgxDateTime)).componentInstance.open();
            fixture.detectChanges();
            await fixture.whenStable();
        }

        async function click(selector: string): Promise<void> {
            dispatchMouseEvent(document.querySelector(selector), 'click');
            fixture.detectChanges();
            await fixture.whenStable();
        }

        const clickSet = () => click('.ngx-dt-container-control-button:last-child');

        it('should show the value on the clock of the adapter', () => {
            const input = createPicker();

            expect(input.value).toBe('2/14/2026, 2:15 AM');
        });

        it('should give the typed date and time on the clock of the adapter', () => {
            const input = createPicker();

            input.value = '2/15/2026, 11:30 PM';
            dispatchFakeEvent(input, 'input');

            expect(fixture.componentInstance.control.value).toEqual(zoned(2026, 1, 15, 23, 30));
        });

        it('should take what the adapter takes as a value', () => {
            const input = createPicker(component => component.control.setValue(new Date(NaN)));

            expect(input.value).toBe('');
            expect(
                fixture.debugElement.query(By.directive(NgxDateTime)).componentInstance.selected(),
            ).toBeNull();
        });

        it('should open at the day and the time of the value on the clock of the adapter', async () => {
            createPicker();
            await open();

            expect(
                document.querySelector('.ngx-dt-calendar-cell-selected')?.textContent?.trim(),
            ).toBe('14');
            const [hours, minutes] = Array.from(
                document.querySelectorAll<HTMLInputElement>('.ngx-dt-timer-input'),
                box => box.value,
            );
            expect([hours, minutes]).toEqual(['02', '15']);
        });

        it('should give the day picked in the calendar with the time of the value', async () => {
            createPicker();
            await open();

            await click('.ngx-dt-calendar-cell[aria-label="February 20, 2026"]');
            await clickSet();

            expect(fixture.componentInstance.control.value).toEqual(zoned(2026, 1, 20, 2, 15));
        });

        it('should keep the value when its text is typed again', () => {
            // The milliseconds, which the date and time on the clock do not have, are kept
            const value = new Date(zoned(2026, 1, 14, 2, 15).getTime() + 250);
            const input = createPicker(component => component.control.setValue(value));
            const emitted: (Date | null)[] = [];
            fixture.componentInstance.control.valueChanges.subscribe(date => emitted.push(date));

            input.value = '2/14/2026, 2:15 AM';
            dispatchFakeEvent(input, 'input');

            expect(emitted).toEqual([]);
            expect(fixture.componentInstance.control.value).toBe(value);
        });

        it('should write the min as the date and time on the clock of the adapter', () => {
            const input = createPicker(component => (component.min = zoned(2026, 1, 14, 0, 30)));

            expect(input.getAttribute('min')).toBe('2026-02-14T00:30:00');
            // The last date and time that the format shows and reads back
            expect(input.getAttribute('max')).toBe('9999-12-31T23:59:59');
        });

        it('should compare the min on the clock of the adapter', async () => {
            // 00:30 of February 14 in the time zone of the adapter is February 13 in UTC
            createPicker(component => (component.min = zoned(2026, 1, 14, 0, 30)));
            await open();

            const cell = (label: string) =>
                document.querySelector(`.ngx-dt-calendar-cell[aria-label="${label}"]`);
            expect(cell('February 13, 2026')?.getAttribute('aria-disabled')).toBe('true');
            expect(cell('February 14, 2026')?.getAttribute('aria-disabled')).toBeNull();
            expect(fixture.componentInstance.control.valid).toBe(true);

            fixture.componentInstance.control.setValue(zoned(2026, 1, 14, 0, 15));
            expect(fixture.componentInstance.control.hasError('ngxDateTimeMin')).toBe(true);
        });
    });
});
