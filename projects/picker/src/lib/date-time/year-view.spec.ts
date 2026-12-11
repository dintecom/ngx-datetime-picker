import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgxDateTimeIntl } from './date-time-intl';
import { provideNgxNativeDateAdapter } from './adapters/native-date/provide-native-date-adapter';
import { APR, DEC, FEB, JAN, JUL, JUN, MAR, NOV, OCT, NGX_DATE_TIME_IMPORTS, SEP, fields } from '../../test-helpers';
import { NgxDateTimeFields } from '../utils/date-fields';
import {
    Component,
    DebugElement,
    signal
} from '@angular/core';
import { NgxYearView } from './year-view';
import { By } from '@angular/platform-browser';
import { Dir } from '@angular/cdk/bidi';
import { dispatchMouseEvent, dispatchKeyboardEvent } from '../../test-helpers';

describe('NgxYearView', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
    imports: [StandardYearView,
        YearViewWithDateFilter,
        YearViewWithMinDate],
    providers: [provideNgxNativeDateAdapter(), NgxDateTimeIntl]
}).compileComponents();
    });

    describe('standard year view', () => {
        let fixture: ComponentFixture<StandardYearView>;
        let testComponent: StandardYearView;
        let yearViewDebugElement: DebugElement;
        let yearViewElement: HTMLElement;
        let yearViewInstance: NgxYearView;

        beforeEach(() => {
            fixture = TestBed.createComponent(StandardYearView);
            fixture.detectChanges();

            yearViewDebugElement = fixture.debugElement.query(
                By.directive(NgxYearView)
            );
            yearViewElement = yearViewDebugElement.nativeElement;
            testComponent = fixture.componentInstance;
            yearViewInstance = yearViewDebugElement.componentInstance;
        });

        it('should have 12 months', () => {
            const cellEls = yearViewElement.querySelectorAll(
                '.ngx-dt-calendar-cell'
            );
            expect(cellEls.length).toBe(12);
        });

        it('should show selected month if in same year', () => {
            const selectedElContent = yearViewElement.querySelector(
                '.ngx-dt-calendar-cell-selected.ngx-dt-calendar-cell-content'
            );
            expect(selectedElContent!.innerHTML.trim()).toBe('Jan');
        });

        it('should NOT show selected month if in different year', () => {
            testComponent.selected.set(fields(2017, JAN, 10));
            fixture.detectChanges();

            const selectedElContent = yearViewElement.querySelector(
                '.ngx-calendar-body-selected.ngx-dt-calendar-cell-content'
            );
            expect(selectedElContent).toBeNull();
        });

        it('should fire change event on cell clicked', () => {
            const cellDecember = yearViewElement.querySelector(
                '[aria-label="December 2018"]'
            );
            dispatchMouseEvent(cellDecember, 'click');
            fixture.detectChanges();

            const selectedElContent = yearViewElement.querySelector(
                '.ngx-dt-calendar-cell-active .ngx-dt-calendar-cell-content'
            );
            expect(selectedElContent!.innerHTML.trim()).toBe('Dec');
        });

        it('should mark active date', () => {
            const cellDecember = yearViewElement.querySelector(
                '[aria-label="January 2018"]'
            );
            expect((cellDecember as HTMLElement).textContent.trim()).toBe('Jan');
            expect(cellDecember!.classList).toContain(
                'ngx-dt-calendar-cell-active'
            );
        });

        it('should allow selection of month with less days than current active date', () => {
            testComponent.pickerMoment.set(fields(2017, JUL, 31));
            fixture.detectChanges();

            const cellJune = yearViewElement.querySelector(
                '[aria-label="June 2017"]'
            );
            dispatchMouseEvent(cellJune, 'click');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2017, JUN, 30));
        });

        it('should decrement month on left arrow press', () => {
            const calendarBodyEl = yearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowLeft');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2017, DEC, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowLeft');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2017, NOV, 5)
            );
        });

        it('should increment month on right arrow press', () => {
            const calendarBodyEl = yearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowRight');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2018, FEB, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowRight');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2018, MAR, 5)
            );
        });

        it('should go up a row on up arrow press', () => {
            const calendarBodyEl = yearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2017, OCT, 5)
            );

            testComponent.pickerMoment.set(fields(2018, JUL, 1));
            fixture.detectChanges();

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2018, APR, 1)
            );

            testComponent.pickerMoment.set(fields(2018, DEC, 10));
            fixture.detectChanges();

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2018, SEP, 10)
            );
        });

        it('should go down a row on down arrow press', () => {
            const calendarBodyEl = yearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowDown');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2018, APR, 5)
            );

            testComponent.pickerMoment.set(fields(2018, JUN, 1));
            fixture.detectChanges();

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowDown');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2018, SEP, 1)
            );

            testComponent.pickerMoment.set(fields(2018, SEP, 30));
            fixture.detectChanges();

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowDown');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2018, DEC, 30)
            );
        });

        it('should go to first month of the year on home press', () => {
            testComponent.pickerMoment.set(fields(2018, SEP, 30));
            fixture.detectChanges();

            const calendarBodyEl = yearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Home');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2018, JAN, 30)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Home');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2018, JAN, 30)
            );
        });

        it('should go to last month of the year on end press', () => {
            testComponent.pickerMoment.set(fields(2018, OCT, 31));
            fixture.detectChanges();

            const calendarBodyEl = yearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'End');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2018, DEC, 31)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'End');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2018, DEC, 31)
            );
        });

        it('should go back one year on page up press', () => {
            testComponent.pickerMoment.set(fields(2016, FEB, 29));
            fixture.detectChanges();

            const calendarBodyEl = yearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageUp');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2015, FEB, 28)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageUp');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2014, FEB, 28)
            );
        });

        it('should go forward one year on page down press', () => {
            testComponent.pickerMoment.set(fields(2016, FEB, 29));
            fixture.detectChanges();

            const calendarBodyEl = yearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageDown');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2017, FEB, 28)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageDown');
            fixture.detectChanges();

            expect(yearViewInstance.pickerMoment()).toEqual(
                fields(2018, FEB, 28)
            );
        });
    });

    describe('year view with date filter', () => {
        let fixture: ComponentFixture<YearViewWithDateFilter>;
        let yearViewNativeElement: Element;

        beforeEach(() => {
            fixture = TestBed.createComponent(YearViewWithDateFilter);
            fixture.detectChanges();

            const yearViewDebugElement = fixture.debugElement.query(
                By.directive(NgxYearView)
            );
            yearViewNativeElement = yearViewDebugElement.nativeElement;
        });

        it('should disable filtered months', () => {
            const cellJan = yearViewNativeElement.querySelector(
                '[aria-label="January 2018"]'
            );
            const cellFeb = yearViewNativeElement.querySelector(
                '[aria-label="February 2018"]'
            );
            expect(cellJan!.classList).not.toContain(
                'ngx-dt-calendar-cell-disabled'
            );
            expect(cellFeb!.classList).toContain(
                'ngx-dt-calendar-cell-disabled'
            );
        });
    });

    describe('year view with a min date', () => {
        let fixture: ComponentFixture<YearViewWithMinDate>;
        let testComponent: YearViewWithMinDate;
        let yearViewElement: HTMLElement;

        const cell = (label: string) => yearViewElement.querySelector(`[aria-label="${label}"]`)!;
        const isDisabled = (label: string) => cell(label).classList.contains('ngx-dt-calendar-cell-disabled');

        beforeEach(() => {
            fixture = TestBed.createComponent(YearViewWithMinDate);
            fixture.detectChanges();

            testComponent = fixture.componentInstance;
            yearViewElement = fixture.debugElement.query(By.directive(NgxYearView)).nativeElement;
        });

        it('should enable the month of the min date when one of its days is selectable', () => {
            expect(isDisabled('February 2018')).toBe(true);
            expect(isDisabled('March 2018')).toBe(false);
        });

        it('should disable the month in yearOnly when its first day is before the min date', () => {
            testComponent.yearOnly.set(true);
            fixture.detectChanges();

            expect(isDisabled('March 2018')).toBe(true);
            expect(isDisabled('April 2018')).toBe(false);
        });

        it('should enable the month of the max date in yearOnly: its first day is selectable', () => {
            testComponent.maxDate.set(fields(2018, SEP, 15));
            testComponent.yearOnly.set(true);
            fixture.detectChanges();

            expect(isDisabled('September 2018')).toBe(false);
            expect(isDisabled('October 2018')).toBe(true);
        });

        it('should disable the months in yearOnly when the filter rejects their first day', () => {
            testComponent.dateFilter.set((date: NgxDateTimeFields) => date.date !== 1);
            fixture.detectChanges();
            expect(isDisabled('May 2018')).toBe(false);

            testComponent.yearOnly.set(true);
            fixture.detectChanges();
            expect(isDisabled('May 2018')).toBe(true);
        });

        it('should not select a disabled month on click', () => {
            dispatchMouseEvent(cell('February 2018'), 'click');
            fixture.detectChanges();

            expect(testComponent.monthSelected).not.toHaveBeenCalled();
            expect(testComponent.selectedChange).not.toHaveBeenCalled();

            dispatchMouseEvent(cell('April 2018'), 'click');
            fixture.detectChanges();

            expect(testComponent.monthSelected).toHaveBeenCalledWith(fields(2018, APR, 1));
            expect(testComponent.selectedChange).toHaveBeenCalledTimes(1);
        });

        it('should not select a disabled month on enter', () => {
            testComponent.yearOnly.set(true);
            fixture.detectChanges();
            const calendarBodyEl = yearViewElement.querySelector('.ngx-dt-calendar-body');

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Enter');
            fixture.detectChanges();

            expect(testComponent.monthSelected).not.toHaveBeenCalled();
            expect(testComponent.selectedChange).not.toHaveBeenCalled();

            testComponent.pickerMoment.set(fields(2018, APR, 20));
            fixture.detectChanges();
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Enter');
            fixture.detectChanges();

            expect(testComponent.monthSelected).toHaveBeenCalledWith(fields(2018, APR, 1));
        });

        it('should select the active month on space', () => {
            const calendarBodyEl = yearViewElement.querySelector('.ngx-dt-calendar-body');

            const event = dispatchKeyboardEvent(calendarBodyEl, 'keydown', ' ');

            expect(testComponent.monthSelected).toHaveBeenCalledWith(fields(2018, MAR, 1));
            expect(testComponent.selectedChange).toHaveBeenCalledWith(fields(2018, MAR, 20));
            expect(event.defaultPrevented).toBe(true);
        });
    });

    describe('right to left', () => {
        it('should swap the left and right arrows', () => {
            const fixture = TestBed.createComponent(RightToLeftYearView);
            fixture.detectChanges();
            const body = fixture.nativeElement.querySelector('.ngx-dt-calendar-body');

            dispatchKeyboardEvent(body, 'keydown', 'ArrowLeft');
            fixture.detectChanges();
            expect(fixture.componentInstance.pickerMoment()).toEqual(fields(2018, FEB, 5));

            dispatchKeyboardEvent(body, 'keydown', 'ArrowRight');
            fixture.detectChanges();
            dispatchKeyboardEvent(body, 'keydown', 'ArrowRight');
            fixture.detectChanges();
            expect(fixture.componentInstance.pickerMoment()).toEqual(fields(2017, DEC, 5));
        });
    });
});

@Component({
    template: `
        <ngx-date-time-year-view
                [selected]="selected()"
                [(pickerMoment)]="pickerMoment"
                (selectedChange)="handleChange($event)" />
    `,
    imports: [NGX_DATE_TIME_IMPORTS]
})
class StandardYearView {
    readonly selected = signal(fields(2018, JAN, 10));
    readonly pickerMoment = signal(fields(2018, JAN, 5));

    handleChange(date: NgxDateTimeFields): void {
        this.pickerMoment.set(date);
    }
}

@Component({
    template: `
        <ngx-date-time-year-view
                [(pickerMoment)]="pickerMoment"
                [dateFilter]="dateFilter" />
    `,
    imports: [NGX_DATE_TIME_IMPORTS]
})
class YearViewWithDateFilter {
    readonly pickerMoment = signal(fields(2018, JAN, 1));
    dateFilter(date: NgxDateTimeFields) {
        return date.month !== FEB;
    }
}

@Component({
    template: `
        <ngx-date-time-year-view
                [pickerMoment]="pickerMoment()"
                [minDate]="minDate()"
                [maxDate]="maxDate()"
                [yearOnly]="yearOnly()"
                [dateFilter]="dateFilter()"
                (monthSelected)="monthSelected($event)"
                (selectedChange)="selectedChange($event)" />
    `,
    imports: [NGX_DATE_TIME_IMPORTS]
})
class YearViewWithMinDate {
    readonly pickerMoment = signal(fields(2018, MAR, 20));
    readonly minDate = signal(fields(2018, MAR, 15));
    readonly maxDate = signal<NgxDateTimeFields | null>(null);
    readonly yearOnly = signal(false);
    readonly dateFilter = signal<((date: NgxDateTimeFields) => boolean) | null>(null);
    readonly monthSelected = vi.fn();
    readonly selectedChange = vi.fn();
}

@Component({
    template: `
        <div dir="rtl">
            <ngx-date-time-year-view [(pickerMoment)]="pickerMoment" />
        </div>
    `,
    imports: [NGX_DATE_TIME_IMPORTS, Dir]
})
class RightToLeftYearView {
    readonly pickerMoment = signal(fields(2018, JAN, 5));
}
