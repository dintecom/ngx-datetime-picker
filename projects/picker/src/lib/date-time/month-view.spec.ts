import { DateTimeAdapter } from './adapter/date-time-adapter';
import { OwlMonthView } from './month-view';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OwlDateTimeIntl } from './date-time-intl';
import { provideOwlNativeDateTime } from './adapter/provide-native-date-time';
import { DEC, FEB, JAN, MAR, NOV, OWL_DATE_TIME_IMPORTS } from '../../test-helpers';
import {
    Component,
    DebugElement,
    signal
} from '@angular/core';
import { By } from '@angular/platform-browser';
import { dispatchKeyboardEvent } from '../../test-helpers';

describe('OwlMonthView', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
    imports: [StandardMonthView,
        MonthViewWithDateFilter],
    providers: [provideOwlNativeDateTime(), OwlDateTimeIntl]
}).compileComponents();
    });

    describe('standard month view', () => {
        let fixture: ComponentFixture<StandardMonthView>;
        let testComponent: StandardMonthView;
        let monthViewDebugElement: DebugElement;
        let monthViewElement: HTMLElement;
        let monthViewInstance: OwlMonthView<Date>;

        beforeEach(() => {
            fixture = TestBed.createComponent(StandardMonthView);
            fixture.detectChanges();

            monthViewDebugElement = fixture.debugElement.query(
                By.directive(OwlMonthView)
            );
            monthViewElement = monthViewDebugElement.nativeElement;
            testComponent = fixture.componentInstance;
            monthViewInstance = monthViewDebugElement.componentInstance;
        });

        it('should have 42 calendar day cells', () => {
            const cellEls = monthViewElement.querySelectorAll(
                '.owl-dt-calendar-cell'
            );
            expect(cellEls.length).toBe(42);
        });

        it('should show selected date if in same month', () => {
            const selectedEl = monthViewElement.querySelector(
                '.owl-dt-calendar-cell-selected'
            );
            expect(selectedEl!.innerHTML.trim()).toBe('10');
        });

        it('should NOT show selected date if in different month', () => {
            testComponent.selected.set(new Date(2018, MAR, 10));
            fixture.detectChanges();
            const selectedEl = monthViewElement.querySelector(
                '.owl-dt-calendar-cell-selected'
            );
            expect(selectedEl).toBeNull();
        });

        it('should mark active date', () => {
            const selectedElContent = monthViewElement.querySelector(
                '.owl-dt-calendar-cell-active .owl-dt-calendar-cell-content'
            );
            expect(selectedElContent!.innerHTML.trim()).toBe('5');
        });

        it('should set Sunday as first day of week by default', () => {
            expect(monthViewInstance.weekStart()).toBe(0);
            const weekdayCells = monthViewElement.querySelectorAll(
                '.owl-dt-weekday'
            );
            expect(weekdayCells[0].getAttribute('aria-label')).toBe('Sunday');
        });

        it('should set Monday as first day of week if firstDayOfWeek set to 1', () => {
            testComponent.firstDayOfWeek.set(1);
            fixture.detectChanges();
            const weekdayCells = monthViewElement.querySelectorAll(
                '.owl-dt-weekday'
            );
            expect(weekdayCells[0].getAttribute('aria-label')).toBe('Monday');
        });

        it('should set Saturday as first day of week if firstDayOfWeek set to 6', () => {
            testComponent.firstDayOfWeek.set(6);
            fixture.detectChanges();
            const weekdayCells = monthViewElement.querySelectorAll(
                '.owl-dt-weekday'
            );
            expect(weekdayCells[0].getAttribute('aria-label')).toBe('Saturday');
        });

        it('should decrement date on left arrow press', () => {
            const calendarBodyEl = monthViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowLeft');
            fixture.detectChanges();
            expect(testComponent.pickerMoment()).toEqual(new Date(2018, JAN, 4));

            testComponent.pickerMoment.set(new Date(2017, JAN, 1));
            fixture.detectChanges();

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowLeft');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2016, DEC, 31));
        });

        it('should increment date on right arrow press', () => {
            const calendarBodyEl = monthViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowRight');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2018, JAN, 6));

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowRight');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2018, JAN, 7));
        });

        it('should read the key of the event, not its keyCode', () => {
            const calendarBodyEl = monthViewElement.querySelector('.owl-dt-calendar-body')!;
            calendarBodyEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2018, JAN, 6));
        });

        it('should go up a row on up arrow press', () => {
            const calendarBodyEl = monthViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2017, DEC, 29));

            testComponent.pickerMoment.set(new Date(2017, JAN, 7));
            fixture.detectChanges();

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2016, DEC, 31));
        });

        it('should go down a row on down arrow press', () => {
            const calendarBodyEl = monthViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowDown');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2018, JAN, 12));

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowDown');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2018, JAN, 19));
        });

        it('should go to beginning of the month on home press', () => {
            testComponent.pickerMoment.set(new Date(2018, JAN, 7));
            fixture.detectChanges();

            const calendarBodyEl = monthViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Home');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2018, JAN, 1));

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Home');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2018, JAN, 1));
        });

        it('should go to end of the month on end press', () => {
            testComponent.pickerMoment.set(new Date(2018, JAN, 7));
            fixture.detectChanges();

            const calendarBodyEl = monthViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'End');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2018, JAN, 31));

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'End');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2018, JAN, 31));
        });

        it('should go back one month on page up press', () => {
            const calendarBodyEl = monthViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageUp');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2017, DEC, 5));

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageUp');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2017, NOV, 5));
        });

        it('should go forward one month on page down press', () => {
            const calendarBodyEl = monthViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageDown');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2018, FEB, 5));

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageDown');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2018, MAR, 5));
        });

        it('should select active date on enter', () => {
            const calendarBodyEl = monthViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowLeft');
            fixture.detectChanges();

            expect(testComponent.selected()).toEqual(new Date(2018, JAN, 10));

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Enter');
            fixture.detectChanges();

            expect(testComponent.selected()).toEqual(new Date(2018, JAN, 4));
        });
    });

    describe('month view with date filter', () => {
        let fixture: ComponentFixture<MonthViewWithDateFilter>;
        let monthViewNativeElement: Element;

        beforeEach(() => {
            fixture = TestBed.createComponent(MonthViewWithDateFilter);
            fixture.detectChanges();

            const monthViewDebugElement = fixture.debugElement.query(
                By.directive(OwlMonthView)
            );
            monthViewNativeElement = monthViewDebugElement.nativeElement;
        });

        it('should disable filtered dates', () => {
            const cellOne = monthViewNativeElement.querySelector(
                '[aria-label="January 1, 2018"]'
            );
            const cellTwo = monthViewNativeElement.querySelector(
                '[aria-label="January 2, 2018"]'
            );
            expect(cellOne!.classList).toContain(
                'owl-dt-calendar-cell-disabled'
            );
            expect(cellTwo!.classList).not.toContain(
                'owl-dt-calendar-cell-disabled'
            );
        });
    });

    describe('standard month view (locale tests)', () => {
        let fixture: ComponentFixture<StandardMonthView>;
        let adapter: DateTimeAdapter<unknown>;
        let monthViewDebugElement: DebugElement;
        let monthViewElement: HTMLElement;

        beforeEach(() => {
            fixture = TestBed.createComponent(StandardMonthView);

            monthViewDebugElement = fixture.debugElement.query(
                By.directive(OwlMonthView)
            );
            adapter = monthViewDebugElement.injector.get(DateTimeAdapter);
            monthViewElement = monthViewDebugElement.nativeElement;
        });

        it('should derive the first day of the week based on the active locale', () => {
            adapter.setLocale('nl-NL');

            fixture.detectChanges();
            const weekdayCells = monthViewElement.querySelectorAll(
                '.owl-dt-weekday'
            );
            expect(weekdayCells[0].getAttribute('aria-label')).toBe('maandag');
        });

        it('should update the default day of the week when locale changes', () => {
            adapter.setLocale('nl-NL');

            fixture.detectChanges();
            const weekdayCellsNl = monthViewElement.querySelectorAll(
                '.owl-dt-weekday'
            );
            expect(weekdayCellsNl[0].getAttribute('aria-label')).toBe('maandag');

            adapter.setLocale('en-US');

            fixture.detectChanges();
            const weekdayCellsUs = monthViewElement.querySelectorAll(
                '.owl-dt-weekday'
            );
            expect(weekdayCellsUs[0].getAttribute('aria-label')).toBe('Sunday');
        });
    });
});

@Component({
    template: `
        <owl-date-time-month-view
                [(selected)]="selected"
                [firstDayOfWeek]="firstDayOfWeek()"
                [(pickerMoment)]="pickerMoment" />
    `,
    imports: [OWL_DATE_TIME_IMPORTS]
})
class StandardMonthView {
    readonly selected = signal(new Date(2018, JAN, 10));
    readonly pickerMoment = signal(new Date(2018, JAN, 5));
    readonly firstDayOfWeek = signal<number | null>(null);
}

@Component({
    template: `
        <owl-date-time-month-view
                [(pickerMoment)]="pickerMoment"
                [dateFilter]="dateFilter" />
    `,
    imports: [OWL_DATE_TIME_IMPORTS]
})
class MonthViewWithDateFilter {
    readonly pickerMoment = signal(new Date(2018, JAN, 1));
    dateFilter(date: Date) {
        return date.getDate() % 2 === 0;
    }
}
