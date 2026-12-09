import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OwlDateTimeIntl } from './date-time-intl';
import { provideOwlNativeDateTime } from './adapter/provide-native-date-time';
import { DEC, JAN, JUL, JUN, OWL_DATE_TIME_IMPORTS } from '../../test-helpers';
import {
    Component,
    DebugElement,
    signal
} from '@angular/core';
import { By } from '@angular/platform-browser';
import {
    OwlMultiYearView,
} from './multi-year-view';
import { dispatchMouseEvent, dispatchKeyboardEvent } from '../../test-helpers';
import { provideOwlDateTime } from './options';
import { DateTimeAdapter } from './adapter/date-time-adapter';

const YEAR_ROWS = 7;
const YEARS_PER_ROW = 3;

describe('OwlMultiYearView', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
    imports: [StandardMultiYearView,
        MultiYearViewWithDateFilter,
        MultiYearViewWithMinDate],
    providers: [provideOwlNativeDateTime(), OwlDateTimeIntl, provideOwlDateTime({ multiYear: { yearRows: YEAR_ROWS, yearsPerRow: YEARS_PER_ROW } }),]
}).compileComponents();
    });

    describe('standard multi-years view', () => {
        let fixture: ComponentFixture<StandardMultiYearView>;
        let testComponent: StandardMultiYearView;
        let multiYearViewDebugElement: DebugElement;
        let multiYearViewElement: HTMLElement;
        let multiYearViewInstance: OwlMultiYearView<Date>;

        beforeEach(() => {
            fixture = TestBed.createComponent(StandardMultiYearView);
            fixture.detectChanges();

            multiYearViewDebugElement = fixture.debugElement.query(
                By.directive(OwlMultiYearView)
            );
            multiYearViewElement = multiYearViewDebugElement.nativeElement;
            testComponent = fixture.componentInstance;
            multiYearViewInstance = multiYearViewDebugElement.componentInstance;
        });

        it('should write the years in the digits of the locale', () => {
            TestBed.inject(DateTimeAdapter).setLocale('ar-EG');
            fixture.detectChanges();

            expect(multiYearViewElement.querySelector('.owl-dt-calendar-cell-selected')!.textContent!.trim()).toBe('٢٠٢٠');
            expect(multiYearViewElement.querySelector('.owl-dt-calendar-header th')!.textContent!.trim()).toBe('٢٠١٦ - ٢٠٣٦');
        });

        it('should have correct number of years', () => {
            const cellEls = multiYearViewElement.querySelectorAll(
                '.owl-dt-calendar-cell'
            );
            expect(cellEls.length).toBe(YEARS_PER_ROW * YEAR_ROWS);
        });

        it('should shows selected year if in same range', () => {
            const selectedElContent = multiYearViewElement.querySelector(
                '.owl-dt-calendar-cell-selected.owl-dt-calendar-cell-content'
            );
            expect(selectedElContent!.innerHTML.trim()).toBe('2020');
        });

        it('should NOT show selected year if in different range', () => {
            testComponent.selected.set(new Date(2040, JAN, 10));
            fixture.detectChanges();

            const selectedElContent = multiYearViewElement.querySelector(
                '.owl-calendar-body-selected.owl-dt-calendar-cell-content'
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
                '.owl-dt-calendar-cell-active .owl-dt-calendar-cell-content'
            );
            expect(selectedElContent!.innerHTML.trim()).toBe('2030');
        });

        it('should mark active date', () => {
            const cell2017 = multiYearViewElement.querySelector(
                '[aria-label="2018"]'
            );
            expect((cell2017 as HTMLElement).textContent.trim()).toBe('2018');
            expect(cell2017!.classList).toContain('owl-dt-calendar-cell-active');
        });

        it('should decrement year on left arrow press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowLeft');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2017, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowLeft');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2016, JAN, 5)
            );
        });

        it('should increment year on right arrow press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowRight');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2019, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowRight');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2020, JAN, 5)
            );
        });

        it('should go up a row on up arrow press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2018 - YEARS_PER_ROW, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2018 - YEARS_PER_ROW * 2, JAN, 5)
            );
        });

        it('should go down a row on down arrow press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowDown');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2018 + YEARS_PER_ROW, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'ArrowDown');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2018 + YEARS_PER_ROW * 2, JAN, 5)
            );
        });

        it('should go to first year in current range on home press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Home');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2016, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Home');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2016, JAN, 5)
            );
        });

        it('should go to last year in current range on end press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'End');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2036, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'End');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2036, JAN, 5)
            );
        });

        it('should go to same index in previous year range page up press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageUp');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2018 - YEARS_PER_ROW * YEAR_ROWS, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageUp');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2018 - YEARS_PER_ROW * YEAR_ROWS * 2, JAN, 5)
            );
        });

        it('should go to same index in next year range on page down press', () => {
            const calendarBodyEl = multiYearViewElement.querySelector(
                '.owl-dt-calendar-body'
            );
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageDown');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2018 + YEARS_PER_ROW * YEAR_ROWS, JAN, 5)
            );

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'PageDown');
            fixture.detectChanges();

            expect(multiYearViewInstance.pickerMoment()).toEqual(
                new Date(2018 + YEARS_PER_ROW * YEAR_ROWS * 2, JAN, 5)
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
                By.directive(OwlMultiYearView)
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
                'owl-dt-calendar-cell-disabled'
            );
            expect(cell2018!.classList).toContain(
                'owl-dt-calendar-cell-disabled'
            );
        });
    });

    describe('multi-years view with a min date', () => {
        let fixture: ComponentFixture<MultiYearViewWithMinDate>;
        let testComponent: MultiYearViewWithMinDate;
        let multiYearViewElement: HTMLElement;

        const cell = (year: number) => multiYearViewElement.querySelector(`[aria-label="${year}"]`)!;
        const isDisabled = (year: number) => cell(year).classList.contains('owl-dt-calendar-cell-disabled');

        beforeEach(() => {
            fixture = TestBed.createComponent(MultiYearViewWithMinDate);
            fixture.detectChanges();

            testComponent = fixture.componentInstance;
            multiYearViewElement = fixture.debugElement.query(By.directive(OwlMultiYearView)).nativeElement;
        });

        it('should enable the year of the min date when one of its days is selectable', () => {
            expect(isDisabled(2017)).toBe(true);
            expect(isDisabled(2018)).toBe(false);
        });

        it('should disable the year in multiyearOnly when its January 1 is before the min date', () => {
            testComponent.multiyearOnly.set(true);
            fixture.detectChanges();

            expect(isDisabled(2018)).toBe(true);
            expect(isDisabled(2019)).toBe(false);
        });

        it('should enable the year of the max date in multiyearOnly: its January 1 is selectable', () => {
            testComponent.maxDate.set(new Date(2019, JUN, 15));
            testComponent.multiyearOnly.set(true);
            fixture.detectChanges();

            expect(isDisabled(2019)).toBe(false);
            expect(isDisabled(2020)).toBe(true);
        });

        it('should enable the year in yearOnly when the first day of one of its months is between the min and the max dates', () => {
            testComponent.minDate.set(new Date(2018, JUN, 15));
            testComponent.maxDate.set(new Date(2018, JUN, 30));
            testComponent.yearOnly.set(true);
            fixture.detectChanges();
            expect(isDisabled(2018)).toBe(true);

            testComponent.maxDate.set(new Date(2018, JUL, 1));
            fixture.detectChanges();
            expect(isDisabled(2018)).toBe(false);
        });

        it('should disable the year in yearOnly when the first days of all its months are before the min date', () => {
            testComponent.minDate.set(new Date(2018, DEC, 15));
            fixture.detectChanges();
            expect(isDisabled(2018)).toBe(false);

            testComponent.yearOnly.set(true);
            fixture.detectChanges();
            expect(isDisabled(2018)).toBe(true);
            expect(isDisabled(2019)).toBe(false);
        });

        it('should not count the filtered days before the min date', () => {
            // The filter passes only the days of January, the min date is in June
            testComponent.dateFilter.set((date: Date) => date.getMonth() === JAN);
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

            expect(testComponent.yearSelected).toHaveBeenCalledWith(new Date(2019, JAN, 1));
            expect(testComponent.selectedChange).toHaveBeenCalledTimes(1);
        });

        it('should not select a disabled year on enter', () => {
            testComponent.multiyearOnly.set(true);
            fixture.detectChanges();
            const calendarBodyEl = multiYearViewElement.querySelector('.owl-dt-calendar-body');

            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Enter');
            fixture.detectChanges();

            expect(testComponent.yearSelected).not.toHaveBeenCalled();
            expect(testComponent.selectedChange).not.toHaveBeenCalled();

            testComponent.pickerMoment.set(new Date(2019, JUN, 20));
            fixture.detectChanges();
            dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Enter');
            fixture.detectChanges();

            expect(testComponent.yearSelected).toHaveBeenCalledWith(new Date(2019, JAN, 1));
        });
    });
});

@Component({
    template: `
        <owl-date-time-multi-year-view
                [selected]="selected()"
                [(pickerMoment)]="pickerMoment"
                (selectedChange)="handleChange($event)" />
    `,
    imports: [OWL_DATE_TIME_IMPORTS]
})
class StandardMultiYearView {
    readonly selected = signal(new Date(2020, JAN, 10));
    readonly pickerMoment = signal(new Date(2018, JAN, 5));

    handleChange(date: Date): void {
        this.pickerMoment.set(new Date(date));
    }
}

@Component({
    template: `
        <owl-date-time-multi-year-view
                [(pickerMoment)]="pickerMoment"
                [dateFilter]="dateFilter" />
    `,
    imports: [OWL_DATE_TIME_IMPORTS]
})
class MultiYearViewWithDateFilter {
    readonly pickerMoment = signal(new Date(2018, JAN, 1));
    dateFilter(date: Date) {
        return date.getFullYear() !== 2018;
    }
}

@Component({
    template: `
        <owl-date-time-multi-year-view
                [pickerMoment]="pickerMoment()"
                [minDate]="minDate()"
                [maxDate]="maxDate()"
                [yearOnly]="yearOnly()"
                [multiyearOnly]="multiyearOnly()"
                [dateFilter]="dateFilter()"
                (yearSelected)="yearSelected($event)"
                (selectedChange)="selectedChange($event)" />
    `,
    imports: [OWL_DATE_TIME_IMPORTS]
})
class MultiYearViewWithMinDate {
    readonly pickerMoment = signal(new Date(2018, JUN, 20));
    readonly minDate = signal(new Date(2018, JUN, 15));
    readonly maxDate = signal<Date | null>(null);
    readonly yearOnly = signal(false);
    readonly multiyearOnly = signal(false);
    readonly dateFilter = signal<((date: Date) => boolean) | null>(null);
    readonly yearSelected = vi.fn();
    readonly selectedChange = vi.fn();
}
