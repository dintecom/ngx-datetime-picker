import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgxDateTimeIntl } from './date-time-intl';
import { provideNgxNativeDateAdapter } from './adapters/native-date/provide-native-date-adapter';
import { DEC, JAN, JUL, JUN, NGX_DATE_TIME_IMPORTS, fields } from '../../test-helpers';
import { NgxDateTimeFields } from '../utils/date-fields';
import {
    Component,
    DebugElement,
    signal
} from '@angular/core';
import { By } from '@angular/platform-browser';
import { Dir } from '@angular/cdk/bidi';
import {
    NgxMultiYearView,
} from './multi-year-view';
import { dispatchMouseEvent, dispatchKeyboardEvent } from '../../test-helpers';
import { provideNgxDateTime } from './options';
import { DateTimeAdapter } from './adapters/date-time-adapter';

const YEAR_ROWS = 7;
const YEARS_PER_ROW = 3;

describe('NgxMultiYearView', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
    imports: [StandardMultiYearView,
        MultiYearViewWithDateFilter,
        MultiYearViewWithMinDate],
    providers: [provideNgxNativeDateAdapter(), NgxDateTimeIntl, provideNgxDateTime({ multiYear: { yearRows: YEAR_ROWS, yearsPerRow: YEARS_PER_ROW } }),]
}).compileComponents();
    });

    describe('standard multi-years view', () => {
        let fixture: ComponentFixture<StandardMultiYearView>;
        let testComponent: StandardMultiYearView;
        let multiYearViewDebugElement: DebugElement;
        let multiYearViewElement: HTMLElement;
        let multiYearViewInstance: NgxMultiYearView;

        beforeEach(() => {
            fixture = TestBed.createComponent(StandardMultiYearView);
            fixture.detectChanges();

            multiYearViewDebugElement = fixture.debugElement.query(
                By.directive(NgxMultiYearView)
            );
            multiYearViewElement = multiYearViewDebugElement.nativeElement;
            testComponent = fixture.componentInstance;
            multiYearViewInstance = multiYearViewDebugElement.componentInstance;
        });

        it('should write the years in the digits of the locale', () => {
            TestBed.inject(DateTimeAdapter).setLocale('ar-EG');
            fixture.detectChanges();

            expect(multiYearViewElement.querySelector('.ngx-dt-calendar-cell-selected')!.textContent!.trim()).toBe('٢٠٢٠');
            expect(multiYearViewElement.querySelector('.ngx-dt-calendar-header th')!.textContent!.trim()).toBe('٢٠١٦ - ٢٠٣٦');
        });

        it('should have correct number of years', () => {
            const cellEls = multiYearViewElement.querySelectorAll(
                '.ngx-dt-calendar-cell'
            );
            expect(cellEls.length).toBe(YEARS_PER_ROW * YEAR_ROWS);
        });

        it('should shows selected year if in same range', () => {
            const selectedElContent = multiYearViewElement.querySelector(
                '.ngx-dt-calendar-cell-selected.ngx-dt-calendar-cell-content'
            );
            expect(selectedElContent!.innerHTML.trim()).toBe('2020');
        });

        it('should NOT show selected year if in different range', () => {
            testComponent.selected.set(fields(2040, JAN, 10));
            fixture.detectChanges();

            const selectedElContent = multiYearViewElement.querySelector(
                '.ngx-calendar-body-selected.ngx-dt-calendar-cell-content'
            );
            expect(selectedElContent).toBeNull();
        });

        it('should fire change event on cell clicked', () => {
            const cellDecember = multiYearViewElement.querySelector(
                '[aria-label="2030"]'
            );
            dispatchMouseEvent(cellDecember, 'click');
            fixture.detectChanges();

            const selectedElContent = multiYearViewElement.querySelector(
                '.ngx-dt-calendar-cell-active .ngx-dt-calendar-cell-content'
            );
            expect(selectedElContent!.innerHTML.trim()).toBe('2030');
        });

        it('should mark active date', () => {
            const cell2017 = multiYearViewElement.querySelector(
                '[aria-label="2018"]'
            );
            expect((cell2017 as HTMLElement).textContent.trim()).toBe('2018');
            expect(cell2017!.classList).toContain('ngx-dt-calendar-cell-active');
        });

        it('should decrement year on left arrow press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowLeft');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2017, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowLeft');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2016, JAN, 5)
            );
        });

        it('should increment year on right arrow press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowRight');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2019, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowRight');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2020, JAN, 5)
            );
        });

        it('should go up a row on up arrow press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2018 - YEARS_PER_ROW, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2018 - YEARS_PER_ROW * 2, JAN, 5)
            );
        });

        it('should go down a row on down arrow press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowDown');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2018 + YEARS_PER_ROW, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowDown');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2018 + YEARS_PER_ROW * 2, JAN, 5)
            );
        });

        it('should go to first year in current range on home press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Home');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2016, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Home');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2016, JAN, 5)
            );
        });

        it('should go to last year in current range on end press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'End');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2036, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'End');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2036, JAN, 5)
            );
        });

        it('should go to same index in previous year range page up press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageUp');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2018 - YEARS_PER_ROW * YEAR_ROWS, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageUp');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2018 - YEARS_PER_ROW * YEAR_ROWS * 2, JAN, 5)
            );
        });

        it('should go to same index in next year range on page down press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.ngx-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageDown');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2018 + YEARS_PER_ROW * YEAR_ROWS, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageDown');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                fields(2018 + YEARS_PER_ROW * YEAR_ROWS * 2, JAN, 5)
            );
        });
    });

    describe('multi-years view with date filter', () => {
        let fixture: ComponentFixture<MultiYearViewWithDateFilter>;
        let multiYearViewElement: Element;

        beforeEach(() => {
            fixture = TestBed.createComponent(
                MultiYearViewWithDateFilter
            );
            fixture.detectChanges();

            const multiYearViewDebugElement = fixture.debugElement.query(
                By.directive(NgxMultiYearView)
            );
            multiYearViewElement = multiYearViewDebugElement.nativeElement;
        });

        it('should disable filtered years', () => {
            const cell2018 = multiYearViewElement.querySelector(
                '[aria-label="2018"]'
            );
            const cell2019 = multiYearViewElement.querySelector(
                '[aria-label="2019"]'
            );
            expect(cell2019!.classList).not.toContain(
                'ngx-dt-calendar-cell-disabled'
            );
            expect(cell2018!.classList).toContain(
                'ngx-dt-calendar-cell-disabled'
            );
        });
    });

    describe('multi-years view with a min date', () => {
        let fixture: ComponentFixture<MultiYearViewWithMinDate>;
        let testComponent: MultiYearViewWithMinDate;
        let multiYearViewElement: HTMLElement;

        const cell = (year: number) => multiYearViewElement.querySelector(`[aria-label="${year}"]`)!;
        const isDisabled = (year: number) => cell(year).classList.contains('ngx-dt-calendar-cell-disabled');

        beforeEach(() => {
            fixture = TestBed.createComponent(MultiYearViewWithMinDate);
            fixture.detectChanges();

            testComponent = fixture.componentInstance;
            multiYearViewElement = fixture.debugElement.query(By.directive(NgxMultiYearView)).nativeElement;
        });

        it('should enable the year of the min date when one of its days is selectable', () => {
            expect(isDisabled(2017)).toBe(true);
            expect(isDisabled(2018)).toBe(false);
        });

        it('should disable the year in multiYearOnly when its January 1 is before the min date', () => {
            testComponent.multiYearOnly.set(true);
            fixture.detectChanges();

            expect(isDisabled(2018)).toBe(true);
            expect(isDisabled(2019)).toBe(false);
        });

        it('should enable the year of the max date in multiYearOnly: its January 1 is selectable', () => {
            testComponent.maxDate.set(fields(2019, JUN, 15));
            testComponent.multiYearOnly.set(true);
            fixture.detectChanges();

            expect(isDisabled(2019)).toBe(false);
            expect(isDisabled(2020)).toBe(true);
        });

        it('should enable the year in yearOnly when the first day of one of its months is between the min and the max dates', () => {
            testComponent.minDate.set(fields(2018, JUN, 15));
            testComponent.maxDate.set(fields(2018, JUN, 30));
            testComponent.yearOnly.set(true);
            fixture.detectChanges();
            expect(isDisabled(2018)).toBe(true);

            testComponent.maxDate.set(fields(2018, JUL, 1));
            fixture.detectChanges();
            expect(isDisabled(2018)).toBe(false);
        });

        it('should disable the year in yearOnly when the first days of all its months are before the min date', () => {
            testComponent.minDate.set(fields(2018, DEC, 15));
            fixture.detectChanges();
            expect(isDisabled(2018)).toBe(false);

            testComponent.yearOnly.set(true);
            fixture.detectChanges();
            expect(isDisabled(2018)).toBe(true);
            expect(isDisabled(2019)).toBe(false);
        });

        it('should not count the filtered days before the min date', () => {
            // The filter passes only the days of January, the min date is in June
            testComponent.dateFilter.set((date: NgxDateTimeFields) => date.month === JAN);
            fixture.detectChanges();

            expect(isDisabled(2018)).toBe(true);
            expect(isDisabled(2019)).toBe(false);
        });

        it('should not select a disabled year on click', () => {
            dispatchMouseEvent(cell(2017), 'click');
            fixture.detectChanges();

            expect(testComponent.yearSelected).not.toHaveBeenCalled();
            expect(testComponent.selectedChange).not.toHaveBeenCalled();

            dispatchMouseEvent(cell(2019), 'click');
            fixture.detectChanges();

            expect(testComponent.yearSelected).toHaveBeenCalledWith(fields(2019, JAN, 1));
            expect(testComponent.selectedChange).toHaveBeenCalledTimes(1);
        });

        it('should not select a disabled year on enter', () => {
            testComponent.multiYearOnly.set(true);
            fixture.detectChanges();
            const calendarBodyEl = multiYearViewElement.querySelector('.ngx-dt-calendar-body');

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Enter');
            fixture.detectChanges();

            expect(testComponent.yearSelected).not.toHaveBeenCalled();
            expect(testComponent.selectedChange).not.toHaveBeenCalled();

            testComponent.pickerMoment.set(fields(2019, JUN, 20));
            fixture.detectChanges();
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Enter');
            fixture.detectChanges();

            expect(testComponent.yearSelected).toHaveBeenCalledWith(fields(2019, JAN, 1));
        });

        it('should select the active year on space', () => {
            const calendarBodyEl = multiYearViewElement.querySelector('.ngx-dt-calendar-body');

            const event = dispatchKeyboardEvent(calendarBodyEl, 'keydown', ' ');

            expect(testComponent.yearSelected).toHaveBeenCalledWith(fields(2018, JAN, 1));
            expect(testComponent.selectedChange).toHaveBeenCalledWith(fields(2018, JUN, 20));
            expect(event.defaultPrevented).toBe(true);
        });
    });

    describe('right to left', () => {
        it('should swap the left and right arrows', () => {
            const fixture = TestBed.createComponent(RightToLeftMultiYearView);
            fixture.detectChanges();
            const body = fixture.nativeElement.querySelector('.ngx-dt-calendar-body');

            dispatchKeyboardEvent(body, 'keydown', 'ArrowLeft');
            fixture.detectChanges();
            expect(fixture.componentInstance.pickerMoment()).toEqual(fields(2019, JAN, 5));

            dispatchKeyboardEvent(body, 'keydown', 'ArrowRight');
            fixture.detectChanges();
            dispatchKeyboardEvent(body, 'keydown', 'ArrowRight');
            fixture.detectChanges();
            expect(fixture.componentInstance.pickerMoment()).toEqual(fields(2017, JAN, 5));
        });
    });
});

@Component({
    template: `
        <ngx-date-time-multi-year-view
                [selected]="selected()"
                [(pickerMoment)]="pickerMoment"
                (selectedChange)="handleChange($event)" />
    `,
    imports: [NGX_DATE_TIME_IMPORTS]
})
class StandardMultiYearView {
    readonly selected = signal(fields(2020, JAN, 10));
    readonly pickerMoment = signal(fields(2018, JAN, 5));

    handleChange(date: NgxDateTimeFields): void {
        this.pickerMoment.set(date);
    }
}

@Component({
    template: `
        <ngx-date-time-multi-year-view
                [(pickerMoment)]="pickerMoment"
                [dateFilter]="dateFilter" />
    `,
    imports: [NGX_DATE_TIME_IMPORTS]
})
class MultiYearViewWithDateFilter {
    readonly pickerMoment = signal(fields(2018, JAN, 1));
    dateFilter(date: NgxDateTimeFields) {
        return date.year !== 2018;
    }
}

@Component({
    template: `
        <ngx-date-time-multi-year-view
                [pickerMoment]="pickerMoment()"
                [minDate]="minDate()"
                [maxDate]="maxDate()"
                [yearOnly]="yearOnly()"
                [multiYearOnly]="multiYearOnly()"
                [dateFilter]="dateFilter()"
                (yearSelected)="yearSelected($event)"
                (selectedChange)="selectedChange($event)" />
    `,
    imports: [NGX_DATE_TIME_IMPORTS]
})
class MultiYearViewWithMinDate {
    readonly pickerMoment = signal(fields(2018, JUN, 20));
    readonly minDate = signal(fields(2018, JUN, 15));
    readonly maxDate = signal<NgxDateTimeFields | null>(null);
    readonly yearOnly = signal(false);
    readonly multiYearOnly = signal(false);
    readonly dateFilter = signal<((date: NgxDateTimeFields) => boolean) | null>(null);
    readonly yearSelected = vi.fn();
    readonly selectedChange = vi.fn();
}

@Component({
    template: `
        <div dir="rtl">
            <ngx-date-time-multi-year-view [(pickerMoment)]="pickerMoment" />
        </div>
    `,
    imports: [NGX_DATE_TIME_IMPORTS, Dir]
})
class RightToLeftMultiYearView {
    readonly pickerMoment = signal(fields(2018, JAN, 5));
}
