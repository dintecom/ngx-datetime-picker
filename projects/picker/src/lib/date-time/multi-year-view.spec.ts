import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OwlDateTimeIntl } from './date-time-intl';
import { provideOwlNativeDateTime } from './adapter/provide-native-date-time';
import { JAN, OWL_DATE_TIME_IMPORTS } from '../../test-helpers';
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

const YEAR_ROWS = 7;
const YEARS_PER_ROW = 3;

describe('OwlMultiYearView', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
    imports: [StandardMultiYearView,
        MultiYearViewWithDateFilter],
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
