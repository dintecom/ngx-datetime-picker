import { Component, Injectable, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    dispatchMouseEvent,
    NGX_DATE_TIME_IMPORTS,
} from '../../../test-helpers';
import {
    addDays,
    createFields,
    differenceInDays,
    NgxDateTimeFields,
} from '../../utils/date-fields';
import { NGX_DATE_TIME_LOCALE } from '../adapters/date-time-adapter';
import { NativeDateAdapter } from '../adapters/native-date/native-date-adapter';
import { provideNgxNativeDateAdapter } from '../adapters/native-date/provide-native-date-adapter';
import { provideNgxAdapter } from '../adapters/provide-adapter';
import { NgxCalendar } from '../calendar';
import { NgxDateTime } from '../date-time';
import { NgxCalendarView } from '../date-time-base';
import { DateTimeCalendar, NgxCalendarDate } from './date-time-calendar';
import { NgxIntlCalendar } from './intl/intl-calendar-directive';
import { provideNgxIntlCalendar } from './intl/provide-intl-calendar';
import { provideNgxCalendar } from './provide-calendar';

/** A calendar of 13 months of 4 weeks from January 1, the last month has the days that are left: 29 or 30 */
@Injectable()
class FourWeekCalendar extends DateTimeCalendar {
    readonly id = 'four-week';

    toCalendarDate(fields: NgxDateTimeFields): NgxCalendarDate {
        const dayOfYear = differenceInDays(fields, createFields(fields.year, 0, 1));
        const month = Math.min(Math.floor(dayOfYear / 28), 12);
        return { year: fields.year, month, date: dayOfYear - month * 28 + 1 };
    }

    fromCalendarDate({ year, month, date }: NgxCalendarDate): NgxDateTimeFields {
        return addDays(createFields(year, 0, 1), month * 28 + date - 1);
    }

    getMonthsInYear(): number {
        return 13;
    }

    getDaysInMonth(year: number, month: number): number {
        return month < 12
            ? 28
            : differenceInDays(createFields(year + 1, 0, 1), createFields(year, 0, 1)) - 12 * 28;
    }

    /** The year is the Gregorian one */
    supportsWeekNumbers(): boolean {
        return true;
    }
}

@Component({
    imports: [NgxCalendar],
    template: `
        <ngx-date-time-calendar
            [startView]="startView()"
            [yearOnly]="yearOnly()"
            [showCalendarWeeks]="showCalendarWeeks()"
            [(pickerMoment)]="moment"
            (selectedChange)="selected.set($event)"
        />
    `,
})
class CalendarOfFourWeeks {
    readonly startView = signal<NgxCalendarView>('month');
    readonly yearOnly = signal(false);
    readonly showCalendarWeeks = signal(false);
    /** January 15, 2026: the day 15 of the first month */
    readonly moment = signal<NgxDateTimeFields | null>(createFields(2026, 0, 15, 9, 30));
    readonly selected = signal<NgxDateTimeFields | null>(null);
}

describe('DateTimeCalendar of an application', () => {
    let fixture: ComponentFixture<CalendarOfFourWeeks>;
    afterEach(() => vi.restoreAllMocks());

    function create(configure: (component: CalendarOfFourWeeks) => void = () => undefined): void {
        // The adapter writes no texts in the calendar: tested below
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        TestBed.configureTestingModule({
            providers: [provideNgxNativeDateAdapter(), provideNgxCalendar(FourWeekCalendar)],
        });
        fixture = TestBed.createComponent(CalendarOfFourWeeks);
        configure(fixture.componentInstance);
        fixture.detectChanges();
    }

    const cells = () => [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
            '.ngx-dt-calendar-cell',
        ),
    ];
    const daysOfMonth = () =>
        cells().filter(cell => !cell.querySelector('.ngx-dt-calendar-cell-out'));
    const press = (key: string) => {
        dispatchKeyboardEvent(fixture.nativeElement.querySelector('tbody'), 'keydown', key);
        fixture.detectChanges();
    };

    it('should show the days of a month of the calendar', () => {
        create();
        expect(daysOfMonth().length).toBe(28);
        // January 15 is the day 15, the names of the days are the ones of the calendar
        expect(
            fixture.nativeElement
                .querySelector('.ngx-dt-calendar-cell-active')
                ?.textContent?.trim(),
        ).toBe('15');
    });

    it('should show the week numbers of a calendar that supports them', () => {
        create(component => component.showCalendarWeeks.set(true));
        expect(
            fixture.nativeElement.querySelectorAll('.ngx-dt-calendar-row-header').length,
        ).toBeGreaterThan(0);
    });

    it('should show no week numbers in a calendar that does not support them', () => {
        vi.spyOn(FourWeekCalendar.prototype, 'supportsWeekNumbers').mockReturnValue(false);
        create(component => component.showCalendarWeeks.set(true));
        expect(fixture.nativeElement.querySelectorAll('.ngx-dt-calendar-row-header').length).toBe(
            0,
        );
    });

    it('should move by a month of the calendar', () => {
        create();
        dispatchMouseEvent(
            fixture.nativeElement.querySelectorAll('.ngx-dt-control-arrow-button')[1],
            'click',
        );
        fixture.detectChanges();

        // The day 15 of the second month: January 1 and 28 + 14 days, the time stays
        expect(fixture.componentInstance.moment()).toEqual(createFields(2026, 1, 12, 9, 30));
    });

    it('should show the last month with the days that are left in the year', () => {
        create(component => component.moment.set(createFields(2026, 11, 20)));
        expect(daysOfMonth().length).toBe(365 - 12 * 28);
    });

    it('should show the months of a year of the calendar', () => {
        create(component => component.startView.set('year'));
        expect(cells().length).toBe(13);
    });

    it('should give the first day of a month of the calendar picked with yearOnly', () => {
        create(component => {
            component.startView.set('year');
            component.yearOnly.set(true);
        });
        dispatchMouseEvent(cells()[12], 'click');
        fixture.detectChanges();

        // The 13th month starts 12 * 28 days after January 1: December 3
        expect(fixture.componentInstance.selected()).toEqual(createFields(2026, 11, 3));
    });

    it('should move to the 13th month and past it into the next year with the keys of the year view', () => {
        create(component => component.startView.set('year'));
        press('End');
        // The day 15 of the 13th month: December 3 and 14 days
        expect(fixture.componentInstance.moment()).toEqual(createFields(2026, 11, 17, 9, 30));

        press('ArrowDown');
        // Three months later: the day 15 of the third month of 2027, January 1 and 2 * 28 + 14 days
        expect(fixture.componentInstance.moment()).toEqual(createFields(2027, 2, 12, 9, 30));
    });

    it('should keep the day of the month with PageUp and PageDown in the month view', () => {
        create();
        press('PageUp');
        // The day 15 of the 13th month of 2025
        expect(fixture.componentInstance.moment()).toEqual(createFields(2025, 11, 17, 9, 30));

        press('PageDown');
        press('PageDown');
        expect(fixture.componentInstance.moment()).toEqual(createFields(2026, 1, 12, 9, 30));
    });
});

@Component({
    imports: [NGX_DATE_TIME_IMPORTS, NgxIntlCalendar],
    template: `
        <div [ngxIntlCalendar]="calendar()">
            <ngx-date-time-inline
                pickerType="date"
                [startView]="startView()"
                [multiYearOnly]="multiYearOnly()"
                showCalendarWeeks
                [(value)]="value"
            />
        </div>
    `,
})
class InlinePickerOfACalendar {
    readonly calendar = signal('gregory');
    readonly startView = signal<NgxCalendarView>('month');
    readonly multiYearOnly = signal(false);
    /** March 10, 2026: Esfand 19, 1404 */
    readonly value = signal<Date | null>(new Date(2026, 2, 10));
}

describe('an inline picker in a calendar that changes', () => {
    let fixture: ComponentFixture<InlinePickerOfACalendar>;

    async function create(
        configure: (component: InlinePickerOfACalendar) => void = () => undefined,
    ): Promise<void> {
        TestBed.configureTestingModule({
            providers: [
                provideNgxNativeDateAdapter(),
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
            ],
        });
        fixture = TestBed.createComponent(InlinePickerOfACalendar);
        configure(fixture.componentInstance);
        fixture.detectChanges();
        await fixture.whenStable();
    }

    async function setCalendar(calendar: string): Promise<void> {
        fixture.componentInstance.calendar.set(calendar);
        fixture.detectChanges();
        await fixture.whenStable();
    }

    const element = () => fixture.nativeElement as HTMLElement;
    const cells = () => [...element().querySelectorAll<HTMLElement>('.ngx-dt-calendar-cell')];
    const daysOfMonth = () =>
        cells().filter(cell => !cell.querySelector('.ngx-dt-calendar-cell-out'));
    const periodText = () =>
        element().querySelector('.ngx-dt-control-period-button')?.textContent ?? '';
    const todayCell = () => element().querySelector('.ngx-dt-calendar-cell[aria-current="date"]');

    it('should show the week numbers in a calendar whose year starts on January 1', async () => {
        const weekNumbers = () => element().querySelectorAll('.ngx-dt-calendar-row-header').length;
        await create();
        expect(weekNumbers()).toBeGreaterThan(0);

        // The Buddhist year is the Gregorian one: its weeks are the Gregorian ones
        await setCalendar('buddhist');
        expect(weekNumbers()).toBeGreaterThan(0);

        // The Persian year starts on March 21: its week 1 would be in another year
        await setCalendar('persian');
        expect(weekNumbers()).toBe(0);
    });

    it('should show the month of the new calendar', async () => {
        await create();
        expect(daysOfMonth().length).toBe(31);
        expect(periodText()).toContain('2026');

        await setCalendar('persian');
        // Esfand of the year 1404 has 29 days
        expect(daysOfMonth().length).toBe(29);
        expect(periodText()).toContain('Esfand 1404');
    });

    it('should show the years and the current one of the new calendar', async () => {
        const today = new Date();
        // A page has 21 years, from a multiple of 21
        const firstOfPage = (year: number) => String(year - (year % 21));
        await create(component => {
            component.startView.set('multi-year');
            component.value.set(today);
        });
        const year = today.getFullYear();
        expect(cells()[0].textContent?.trim()).toBe(firstOfPage(year));
        expect(todayCell()?.textContent?.trim()).toBe(String(year));

        await setCalendar('persian');
        const persianYear = Number(
            new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', { year: 'numeric' })
                .formatToParts(today)
                .find(part => part.type === 'year')?.value,
        );
        expect(cells()[0].textContent).toContain(firstOfPage(persianYear));
        expect(todayCell()?.textContent).toContain(String(persianYear));
    });

    it('should give the first day of a year of the calendar picked with multiYearOnly', async () => {
        await create(component => {
            component.calendar.set('persian');
            component.multiYearOnly.set(true);
        });
        dispatchMouseEvent(
            cells().find(cell => cell.textContent?.includes('1405')),
            'click',
        );
        fixture.detectChanges();

        // Farvardin 1, 1405
        expect(fixture.componentInstance.value()).toEqual(new Date(2026, 2, 21));
    });
});

@Component({
    imports: [NgxCalendar, NgxIntlCalendar],
    template: `
        <div [ngxIntlCalendar]="calendar()">
            <ngx-date-time-calendar
                [startView]="startView()"
                [yearOnly]="yearOnly()"
                [multiYearOnly]="multiYearOnly()"
                [minDate]="minDate"
                [pickerMoment]="moment()"
            />
        </div>
    `,
})
class CalendarOfIntl {
    readonly calendar = signal('persian');
    readonly startView = signal<NgxCalendarView>('year');
    readonly yearOnly = signal(false);
    readonly multiYearOnly = signal(false);
    /** Farvardin 5, 1405: the Persian year starts on March 21 */
    readonly minDate = createFields(2026, 2, 25);
    readonly moment = signal(createFields(2026, 2, 10));
}

describe('a min in another month of the calendar', () => {
    let fixture: ComponentFixture<CalendarOfIntl>;

    function create(configure: (component: CalendarOfIntl) => void): void {
        TestBed.configureTestingModule({
            providers: [
                provideNgxNativeDateAdapter(),
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
            ],
        });
        fixture = TestBed.createComponent(CalendarOfIntl);
        configure(fixture.componentInstance);
        fixture.detectChanges();
    }

    const isEnabled = (text: string) => {
        const cell = [
            ...(fixture.nativeElement as HTMLElement).querySelectorAll('.ngx-dt-calendar-cell'),
        ].find(item => item.textContent?.trim().startsWith(text));
        expect(cell).toBeDefined();
        return !cell?.classList.contains('ngx-dt-calendar-cell-disabled');
    };

    it('should disable the year that starts before the min with multiYearOnly', () => {
        create(component => component.multiYearOnly.set(true));
        expect(isEnabled('1404')).toBe(false);
        // The picked year is its first day: March 21, before the min
        expect(isEnabled('1405')).toBe(false);
        expect(isEnabled('1406')).toBe(true);
    });

    it('should enable a month with a day from the min, or with yearOnly with its first day from the min', () => {
        // Esfand 1404 ends on March 20, before the min of March 25
        create(() => undefined);
        expect(isEnabled('Esfand')).toBe(false);

        // Farvardin 1405 has the days from March 25, its first day is March 21
        fixture.componentInstance.moment.set(createFields(2026, 3, 1));
        fixture.detectChanges();
        expect(isEnabled('Farvardin')).toBe(true);
        fixture.componentInstance.yearOnly.set(true);
        fixture.detectChanges();
        expect(isEnabled('Farvardin')).toBe(false);
        expect(isEnabled('Ordibehesht')).toBe(true);
    });
});

@Component({
    imports: [NGX_DATE_TIME_IMPORTS, ReactiveFormsModule, NgxIntlCalendar],
    template: `
        <div [ngxIntlCalendar]="calendar()">
            <input [ngxDateTime]="picker" [formControl]="date" />
            <ngx-date-time #picker pickerType="date" />
        </div>
        <input id="gregorian" [ngxDateTime]="gregorianPicker" [formControl]="gregorianDate" />
        <ngx-date-time #gregorianPicker pickerType="date" />
    `,
})
class PickersOfCalendars {
    readonly calendar = signal('persian');
    /** Farvardin 1, 1405 */
    readonly date = new FormControl<Date | null>(new Date(2026, 2, 21));
    readonly gregorianDate = new FormControl<Date | null>(new Date(2026, 2, 21));
    readonly picker = viewChild.required<NgxDateTime<Date>>('picker');
}

@Component({
    imports: [NGX_DATE_TIME_IMPORTS, ReactiveFormsModule, NgxIntlCalendar],
    template: `
        <div ngxIntlCalendar="persian">
            <input [ngxDateTime]="picker" [formControl]="date" />
        </div>
        <ngx-date-time #picker pickerType="date" />
    `,
})
class PickerOutsideTheCalendar {
    readonly date = new FormControl<Date | null>(new Date(2026, 2, 21));
}

@Component({
    selector: 'app-hebrew-picker',
    imports: [NGX_DATE_TIME_IMPORTS, ReactiveFormsModule],
    providers: provideNgxIntlCalendar('hebrew'),
    template: `
        <input [ngxDateTime]="picker" [formControl]="date" />
        <ngx-date-time #picker pickerType="date" />
    `,
})
class HebrewPicker {
    readonly date = new FormControl<Date | null>(new Date(2026, 2, 21));
}

@Component({
    imports: [NgxIntlCalendar, HebrewPicker],
    template: `
        <div ngxIntlCalendar="persian">
            <app-hebrew-picker />
        </div>
    `,
})
class ProviderInsideTheCalendar {}

describe('the ngxIntlCalendar directive', () => {
    let fixture: ComponentFixture<PickersOfCalendars>;

    async function create(): Promise<void> {
        TestBed.configureTestingModule({
            providers: [
                provideNgxNativeDateAdapter(),
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
            ],
        });
        fixture = TestBed.createComponent(PickersOfCalendars);
        fixture.detectChanges();
        await fixture.whenStable();
    }

    const input = (selector = 'input') =>
        fixture.nativeElement.querySelector(selector) as HTMLInputElement;

    it('should show the value in the calendar of the element, the ones outside keep their calendar', async () => {
        await create();
        expect(input().value).toBe('1/1/1405 AP');
        expect(input('#gregorian').value).toBe('3/21/2026');
    });

    it('should read a typed date of the calendar', async () => {
        await create();
        input().value = '1/31/1405 AP';
        dispatchFakeEvent(input(), 'input');
        expect(fixture.componentInstance.date.value).toEqual(new Date(2026, 3, 20));
    });

    it('should show the months and the days of the calendar in its popup', async () => {
        await create();
        fixture.componentInstance.picker().open();
        fixture.detectChanges();
        await fixture.whenStable();

        const cells = [...document.querySelectorAll('.ngx-dt-calendar-cell')];
        const days = cells.filter(cell => !cell.querySelector('.ngx-dt-calendar-cell-out'));
        // Farvardin has 31 days
        expect(days.length).toBe(31);
        expect(document.querySelector('.ngx-dt-control-period-button')?.textContent).toContain(
            'Farvardin 1405',
        );
    });

    it('should follow a calendar that changes', async () => {
        await create();
        fixture.componentInstance.calendar.set('hebrew');
        fixture.detectChanges();
        await fixture.whenStable();
        expect(input().value).toBe('3 Nisan 5786');
    });

    it('should show the Gregorian calendar for an id that Intl has not', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        await create();
        fixture.componentInstance.calendar.set('gregorian');
        fixture.detectChanges();
        await fixture.whenStable();
        expect(input().value).toBe('3/21/2026');
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('no calendar "gregorian"'));
        vi.restoreAllMocks();
    });

    it('should give way to a calendar provided inside the element', async () => {
        TestBed.configureTestingModule({
            providers: [
                provideNgxNativeDateAdapter(),
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
            ],
        });
        const inside = TestBed.createComponent(ProviderInsideTheCalendar);
        inside.detectChanges();
        await inside.whenStable();
        expect((inside.nativeElement.querySelector('input') as HTMLInputElement).value).toBe(
            '3 Nisan 5786',
        );
    });

    it('should show the dates of an input in the calendar of its picker', async () => {
        TestBed.configureTestingModule({
            providers: [
                provideNgxNativeDateAdapter(),
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
            ],
        });
        const outside = TestBed.createComponent(PickerOutsideTheCalendar);
        outside.detectChanges();
        await outside.whenStable();
        // The picker is outside the element: the Gregorian calendar, as its formats
        expect((outside.nativeElement.querySelector('input') as HTMLInputElement).value).toBe(
            '3/21/2026',
        );
    });
});

/** An adapter of the Gregorian texts only */
@Injectable()
class GregorianOnlyAdapter extends NativeDateAdapter {
    override supportsCalendar(calendar: DateTimeCalendar): boolean {
        return calendar.id === 'gregory';
    }
}

@Component({
    imports: [NGX_DATE_TIME_IMPORTS, ReactiveFormsModule],
    template: `
        <input [ngxDateTime]="picker" [formControl]="date" />
        <ngx-date-time #picker />
    `,
})
class PickerOfAnAdapter {
    readonly date = new FormControl<Date | null>(null);
}

describe('a calendar that the adapter does not support', () => {
    afterEach(() => vi.restoreAllMocks());

    it('should be told in the development mode', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        TestBed.configureTestingModule({
            providers: [provideNgxAdapter(GregorianOnlyAdapter), provideNgxIntlCalendar('persian')],
        });
        const fixture = TestBed.createComponent(PickerOfAnAdapter);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(warn).toHaveBeenCalledWith(
            expect.stringContaining('writes no texts in the calendar "persian"'),
        );
    });

    it('should be written in the Gregorian calendar by an adapter of Intl when Intl has not the calendar', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        TestBed.configureTestingModule({
            providers: [
                provideNgxNativeDateAdapter(),
                provideNgxCalendar(FourWeekCalendar),
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
            ],
        });
        const fixture = TestBed.createComponent(PickerOfAnAdapter);
        fixture.componentInstance.date.setValue(new Date(2026, 2, 21));
        fixture.detectChanges();
        await fixture.whenStable();
        expect((fixture.nativeElement.querySelector('input') as HTMLInputElement).value).toBe(
            '3/21/2026, 12:00 AM',
        );
        expect(warn).toHaveBeenCalledWith(
            expect.stringContaining('writes no texts in the calendar "four-week"'),
        );
    });

    it('should be told for a calendar alone and for a calendar that changes', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        TestBed.configureTestingModule({ providers: [provideNgxAdapter(GregorianOnlyAdapter)] });
        const fixture = TestBed.createComponent(CalendarOfIntl);
        fixture.componentInstance.calendar.set('gregory');
        fixture.detectChanges();
        await fixture.whenStable();
        expect(warn).not.toHaveBeenCalled();

        fixture.componentInstance.calendar.set('coptic');
        fixture.detectChanges();
        await fixture.whenStable();
        expect(warn).toHaveBeenCalledWith(
            expect.stringContaining('writes no texts in the calendar "coptic"'),
        );
    });
});
