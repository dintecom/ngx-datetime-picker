import { Dir } from '@angular/cdk/bidi';
import { Component, DebugElement, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
    DEC,
    FEB,
    JAN,
    MAR,
    NGX_DATE_TIME_IMPORTS,
    NOV,
    dispatchKeyboardEvent,
    fields,
} from '../../test-helpers';
import { NgxDateTimeFields } from '../utils/date-fields';
import { DateTimeAdapter } from './adapters/date-time-adapter';
import { provideNgxNativeDateAdapter } from './adapters/native-date/provide-native-date-adapter';
import { NgxDateTimeIntl } from './date-time-intl';
import { NgxMonthView } from './month-view';

describe('NgxMonthView', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [StandardMonthView, MonthViewWithDateFilter, MonthViewWithWeekNumbers],
            providers: [provideNgxNativeDateAdapter(), NgxDateTimeIntl],
        }).compileComponents();
    });

    describe('standard month view', () => {
        let fixture: ComponentFixture<StandardMonthView>;
        let testComponent: StandardMonthView;
        let monthViewDebugElement: DebugElement;
        let monthViewElement: HTMLElement;
        let monthViewInstance: NgxMonthView;

        beforeEach(() => {
            fixture = TestBed.createComponent(StandardMonthView);
            fixture.detectChanges();

            monthViewDebugElement = fixture.debugElement.query(By.directive(NgxMonthView));
            monthViewElement = monthViewDebugElement.nativeElement;
            testComponent = fixture.componentInstance;
            monthViewInstance = monthViewDebugElement.componentInstance;
        });

        it('should have 42 calendar day cells', () => {
            const cellEls = monthViewElement.querySelectorAll('.ngx-dt-calendar-cell');
            expect(cellEls.length).toBe(42);
        });

        it('should show selected date if in same month', () => {
            const selectedEl = monthViewElement.querySelector('.ngx-dt-calendar-cell-selected');
            expect(selectedEl!.innerHTML.trim()).toBe('10');
        });

        it('should NOT show selected date if in different month', () => {
            testComponent.selected.set(fields(2018, MAR, 10));
            fixture.detectChanges();
            const selectedEl = monthViewElement.querySelector('.ngx-dt-calendar-cell-selected');
            expect(selectedEl).toBeNull();
        });

        it('should mark active date', () => {
            const selectedElContent = monthViewElement.querySelector(
                '.ngx-dt-calendar-cell-active .ngx-dt-calendar-cell-content',
            );
            expect(selectedElContent!.innerHTML.trim()).toBe('5');
        });

        it('should set Sunday as first day of week by default', () => {
            expect(monthViewInstance.weekStart()).toBe(0);
            const weekdayCells = monthViewElement.querySelectorAll('.ngx-dt-weekday');
            expect(weekdayCells[0].getAttribute('aria-label')).toBe('Sunday');
        });

        it('should set Monday as first day of week if firstDayOfWeek set to 1', () => {
            testComponent.firstDayOfWeek.set(1);
            fixture.detectChanges();
            const weekdayCells = monthViewElement.querySelectorAll('.ngx-dt-weekday');
            expect(weekdayCells[0].getAttribute('aria-label')).toBe('Monday');
        });

        it('should set Saturday as first day of week if firstDayOfWeek set to 6', () => {
            testComponent.firstDayOfWeek.set(6);
            fixture.detectChanges();
            const weekdayCells = monthViewElement.querySelectorAll('.ngx-dt-weekday');
            expect(weekdayCells[0].getAttribute('aria-label')).toBe('Saturday');
        });

        it('should decrement date on left arrow press', () => {
            const calendarBodyEl = monthViewElement.querySelector('.ngx-dt-calendar-body');
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowLeft');
            fixture.detectChanges();
            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 4));

            testComponent.pickerMoment.set(fields(2017, JAN, 1));
            fixture.detectChanges();

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowLeft');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2016, DEC, 31));
        });

        it('should increment date on right arrow press', () => {
            const calendarBodyEl = monthViewElement.querySelector('.ngx-dt-calendar-body');
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowRight');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 6));

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowRight');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 7));
        });

        it('should read the key of the event, not its keyCode', () => {
            const calendarBodyEl = monthViewElement.querySelector('.ngx-dt-calendar-body')!;
            calendarBodyEl.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
            );
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 6));
        });

        it('should go up a row on up arrow press', () => {
            const calendarBodyEl = monthViewElement.querySelector('.ngx-dt-calendar-body');
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2017, DEC, 29));

            testComponent.pickerMoment.set(fields(2017, JAN, 7));
            fixture.detectChanges();

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2016, DEC, 31));
        });

        it('should go down a row on down arrow press', () => {
            const calendarBodyEl = monthViewElement.querySelector('.ngx-dt-calendar-body');
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowDown');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 12));

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowDown');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 19));
        });

        it('should go to beginning of the month on home press', () => {
            testComponent.pickerMoment.set(fields(2018, JAN, 7));
            fixture.detectChanges();

            const calendarBodyEl = monthViewElement.querySelector('.ngx-dt-calendar-body');
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Home');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 1));

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Home');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 1));
        });

        it('should go to end of the month on end press', () => {
            testComponent.pickerMoment.set(fields(2018, JAN, 7));
            fixture.detectChanges();

            const calendarBodyEl = monthViewElement.querySelector('.ngx-dt-calendar-body');
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'End');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31));

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'End');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31));
        });

        it('should go back one month on page up press', () => {
            const calendarBodyEl = monthViewElement.querySelector('.ngx-dt-calendar-body');
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageUp');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2017, DEC, 5));

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageUp');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2017, NOV, 5));
        });

        it('should go forward one month on page down press', () => {
            const calendarBodyEl = monthViewElement.querySelector('.ngx-dt-calendar-body');
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageDown');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2018, FEB, 5));

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageDown');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2018, MAR, 5));
        });

        it('should select active date on enter', () => {
            const calendarBodyEl = monthViewElement.querySelector('.ngx-dt-calendar-body');
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowLeft');
            fixture.detectChanges();

            expect(testComponent.selected()).toEqual(fields(2018, JAN, 10));

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Enter');
            fixture.detectChanges();

            expect(testComponent.selected()).toEqual(fields(2018, JAN, 4));
        });

        it('should select active date on space', () => {
            const calendarBodyEl = monthViewElement.querySelector('.ngx-dt-calendar-body');
            const event = dispatchKeyboardEvent(calendarBodyEl, 'keydown', ' ');
            fixture.detectChanges();

            expect(testComponent.selected()).toEqual(fields(2018, JAN, 5));
            expect(event.defaultPrevented).toBe(true);
        });

        it('should be a grid of grid cells with the weekdays in it, without a label on its own', () => {
            const grid = monthViewElement.querySelector('[role="grid"]')!;

            expect(grid.tagName).toBe('TABLE');
            expect(grid.hasAttribute('aria-labelledby')).toBe(false);
            expect(grid.querySelectorAll('th.ngx-dt-weekday').length).toBe(7);
            expect(grid.querySelectorAll('td[role="gridcell"]').length).toBe(42);
        });
    });

    describe('month view with a min and a max date', () => {
        let fixture: ComponentFixture<MonthViewWithMinMax>;
        let testComponent: MonthViewWithMinMax;

        const pressEnterOn = (date: NgxDateTimeFields) => {
            testComponent.pickerMoment.set(date);
            fixture.detectChanges();
            dispatchKeyboardEvent(
                fixture.nativeElement.querySelector('.ngx-dt-calendar-body'),
                'keydown',
                'Enter',
            );
        };

        beforeEach(() => {
            fixture = TestBed.createComponent(MonthViewWithMinMax);
            testComponent = fixture.componentInstance;
            fixture.detectChanges();
        });

        it('should not select an active date before the min or after the max on enter', () => {
            pressEnterOn(fields(2018, JAN, 9));
            pressEnterOn(fields(2018, JAN, 21));

            expect(testComponent.selectedChange).not.toHaveBeenCalled();
        });

        it('should select an active date between the min and the max on enter', () => {
            pressEnterOn(fields(2018, JAN, 20));

            expect(testComponent.selectedChange).toHaveBeenCalledWith(fields(2018, JAN, 20));
        });
    });

    describe('month view with date filter', () => {
        let fixture: ComponentFixture<MonthViewWithDateFilter>;
        let monthViewNativeElement: Element;

        beforeEach(() => {
            fixture = TestBed.createComponent(MonthViewWithDateFilter);
            fixture.detectChanges();

            const monthViewDebugElement = fixture.debugElement.query(By.directive(NgxMonthView));
            monthViewNativeElement = monthViewDebugElement.nativeElement;
        });

        it('should disable filtered dates', () => {
            const cellOne = monthViewNativeElement.querySelector('[aria-label="January 1, 2018"]');
            const cellTwo = monthViewNativeElement.querySelector('[aria-label="January 2, 2018"]');
            expect(cellOne!.classList).toContain('ngx-dt-calendar-cell-disabled');
            expect(cellTwo!.classList).not.toContain('ngx-dt-calendar-cell-disabled');
        });
    });

    describe('standard month view (locale tests)', () => {
        let fixture: ComponentFixture<StandardMonthView>;
        let adapter: DateTimeAdapter<unknown>;
        let monthViewDebugElement: DebugElement;
        let monthViewElement: HTMLElement;

        beforeEach(() => {
            fixture = TestBed.createComponent(StandardMonthView);

            monthViewDebugElement = fixture.debugElement.query(By.directive(NgxMonthView));
            adapter = monthViewDebugElement.injector.get(DateTimeAdapter);
            monthViewElement = monthViewDebugElement.nativeElement;
        });

        it('should derive the first day of the week based on the active locale', () => {
            adapter.setLocale('nl-NL');

            fixture.detectChanges();
            const weekdayCells = monthViewElement.querySelectorAll('.ngx-dt-weekday');
            expect(weekdayCells[0].getAttribute('aria-label')).toBe('maandag');
        });

        it('should update the default day of the week when locale changes', () => {
            adapter.setLocale('nl-NL');

            fixture.detectChanges();
            const weekdayCellsNl = monthViewElement.querySelectorAll('.ngx-dt-weekday');
            expect(weekdayCellsNl[0].getAttribute('aria-label')).toBe('maandag');

            adapter.setLocale('en-US');

            fixture.detectChanges();
            const weekdayCellsUs = monthViewElement.querySelectorAll('.ngx-dt-weekday');
            expect(weekdayCellsUs[0].getAttribute('aria-label')).toBe('Sunday');
        });

        it('should write the days in the digits of the locale', () => {
            const dayNames = () =>
                [...monthViewElement.querySelectorAll('.ngx-dt-calendar-cell-content')].map(cell =>
                    cell.textContent!.trim(),
                );

            adapter.setLocale('ar-EG');
            fixture.detectChanges();
            expect(dayNames()).toContain('١٥');

            // Without the 日 that Intl writes after a day alone
            adapter.setLocale('ja');
            fixture.detectChanges();
            expect(dayNames()).toContain('15');
        });
    });

    describe('month view with the week numbers', () => {
        let fixture: ComponentFixture<MonthViewWithWeekNumbers>;

        const weekNumbers = () =>
            [...fixture.nativeElement.querySelectorAll('.ngx-dt-calendar-row-header')].map(
                (item: HTMLElement) => item.textContent.trim(),
            );

        beforeEach(() => {
            fixture = TestBed.createComponent(MonthViewWithWeekNumbers);
            fixture.detectChanges();
        });

        it('should number the rows by the weeks of the locale: Sunday and the week of January 1 for en-US', () => {
            // The first row of January 2026 starts on Sunday, December 28, 2025: the week of January 1
            expect(weekNumbers()).toEqual(['1', '2', '3', '4', '5', '6']);
        });

        it('should head each row of days with its week number', () => {
            const rows: HTMLElement[] = [...fixture.nativeElement.querySelectorAll('tbody tr')];
            const headers = rows.map(row => row.firstElementChild);
            expect(headers.map(header => header?.getAttribute('scope'))).toEqual(
                Array(6).fill('row'),
            );
            expect(headers.map(header => header?.textContent.trim())).toEqual(weekNumbers());

            // The column of the week numbers has a header of its own over it, the divider spans it
            const head: HTMLElement = fixture.nativeElement.querySelector('thead');
            expect(head.querySelectorAll('.ngx-dt-weekdays th').length).toBe(8);
            expect(
                head.querySelector('.ngx-dt-calendar-table-divider')?.getAttribute('colspan'),
            ).toBe('8');
        });

        it('should number the rows by the ISO 8601 weeks for de', () => {
            TestBed.inject(DateTimeAdapter).setLocale('de');
            fixture.componentInstance.pickerMoment.set(fields(2021, JAN, 15));
            fixture.detectChanges();

            // The first row of January 2021 starts on Monday, December 28, 2020: the week 53 of 2020
            expect(weekNumbers()).toEqual(['53', '1', '2', '3', '4', '5']);
        });

        it('should write the week numbers in the digits of the locale', () => {
            TestBed.inject(DateTimeAdapter).setLocale('ar-EG');
            fixture.detectChanges();

            // Egypt starts the week on Saturday: the first row of January 2026 starts on December 27, 2025
            expect(weekNumbers()).toEqual(['١', '٢', '٣', '٤', '٥', '٦']);
        });
    });

    describe('right to left', () => {
        it('should swap the left and right arrows', () => {
            const fixture = TestBed.createComponent(RightToLeftMonthView);
            fixture.detectChanges();
            const body = fixture.nativeElement.querySelector('.ngx-dt-calendar-body');

            dispatchKeyboardEvent(body, 'keydown', 'ArrowLeft');
            fixture.detectChanges();
            expect(fixture.componentInstance.pickerMoment()).toEqual(fields(2018, JAN, 6));

            dispatchKeyboardEvent(body, 'keydown', 'ArrowRight');
            fixture.detectChanges();
            dispatchKeyboardEvent(body, 'keydown', 'ArrowRight');
            fixture.detectChanges();
            expect(fixture.componentInstance.pickerMoment()).toEqual(fields(2018, JAN, 4));
        });
    });
});

@Component({
    template: `
        <ngx-date-time-month-view
            [(selected)]="selected"
            [firstDayOfWeek]="firstDayOfWeek()"
            [(pickerMoment)]="pickerMoment"
        />
    `,
    imports: [NGX_DATE_TIME_IMPORTS],
})
class StandardMonthView {
    readonly selected = signal(fields(2018, JAN, 10));
    readonly pickerMoment = signal(fields(2018, JAN, 5));
    readonly firstDayOfWeek = signal<number | null>(null);
}

@Component({
    template: `
        <ngx-date-time-month-view [(pickerMoment)]="pickerMoment" [dateFilter]="dateFilter" />
    `,
    imports: [NGX_DATE_TIME_IMPORTS],
})
class MonthViewWithDateFilter {
    readonly pickerMoment = signal(fields(2018, JAN, 1));
    dateFilter(date: NgxDateTimeFields) {
        return date.date % 2 === 0;
    }
}

@Component({
    template: `
        <ngx-date-time-month-view
            [pickerMoment]="pickerMoment()"
            [minDate]="minDate"
            [maxDate]="maxDate"
            (selectedChange)="selectedChange($event)"
        />
    `,
    imports: [NGX_DATE_TIME_IMPORTS],
})
class MonthViewWithMinMax {
    readonly pickerMoment = signal(fields(2018, JAN, 15));
    readonly minDate = fields(2018, JAN, 10);
    readonly maxDate = fields(2018, JAN, 20);
    readonly selectedChange = vi.fn();
}

@Component({
    template: `
        <ngx-date-time-month-view [showCalendarWeeks]="true" [pickerMoment]="pickerMoment()" />
    `,
    imports: [NGX_DATE_TIME_IMPORTS],
})
class MonthViewWithWeekNumbers {
    readonly pickerMoment = signal(fields(2026, JAN, 15));
}

@Component({
    template: `
        <div dir="rtl">
            <ngx-date-time-month-view [(pickerMoment)]="pickerMoment" />
        </div>
    `,
    imports: [NGX_DATE_TIME_IMPORTS, Dir],
})
class RightToLeftMonthView {
    readonly pickerMoment = signal(fields(2018, JAN, 5));
}
