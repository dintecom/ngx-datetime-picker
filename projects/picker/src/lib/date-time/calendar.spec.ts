import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import {
    DEC,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    dispatchMouseEvent,
    FEB,
    JAN,
    MAR,
    NOV,
    OCT,
    OWL_DATE_TIME_IMPORTS
} from '../../test-helpers';
import { provideOwlNativeDateTime } from './adapter/provide-native-date-time';
import { OwlCalendar } from './calendar';
import { OwlDateTimeIntl } from './date-time-intl';
import { By } from '@angular/platform-browser';
import { DateView, DateViewType, SelectMode } from './date-time-base';

describe('OwlCalendar', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                StandardCalendar,
                CalendarWithCalendarWeeks,
                CalendarWithMinMax,
                CalendarWithDateFilter
            ],
            providers: [provideOwlNativeDateTime()]
        });
    });

    describe('standard calendar', () => {
        let fixture: ComponentFixture<StandardCalendar>;
        let testComponent: StandardCalendar;
        let calendarElement: HTMLElement;
        let periodButton: HTMLElement;
        let calendarInstance: OwlCalendar<Date>;

        beforeEach(() => {
            fixture = TestBed.createComponent(StandardCalendar);
            fixture.detectChanges();

            const calendarDebugElement = fixture.debugElement.query(
                By.directive(OwlCalendar)
            );
            calendarElement = calendarDebugElement.nativeElement;

            periodButton = calendarElement.querySelector(
                '.owl-dt-control-period-button'
            ) as HTMLElement;
            calendarInstance = calendarDebugElement.componentInstance;
            testComponent = fixture.componentInstance;
        });

        it('should be in month view with specified month active', () => {
            expect(calendarInstance.currentView()).toBe(DateView.MONTH);
            expect(calendarInstance.moment()).toEqual(
                new Date(2018, JAN, 31)
            );
        });

        it('should select date in month view', () => {
            const monthCell = calendarElement.querySelector(
                '[aria-label="January 31, 2018"]'
            );
            (monthCell as HTMLElement).click();

            fixture.detectChanges();
            expect(calendarInstance.currentView()).toBe(DateView.MONTH);
            expect(testComponent.selected()).toEqual(new Date(2018, JAN, 31));
        });

        it('should emit the selected month on cell clicked in year view', () => {
            periodButton.click();
            fixture.detectChanges();

            expect(calendarInstance.currentView()).toBe(DateView.MULTI_YEARS);
            expect(calendarInstance.moment()).toEqual(
                new Date(2018, JAN, 31)
            );

            (calendarElement.querySelector(
                '.owl-dt-calendar-cell-active'
            ) as HTMLElement).click();

            fixture.detectChanges();

            expect(calendarInstance.currentView()).toBe(DateView.YEAR);

            (calendarElement.querySelector(
                '.owl-dt-calendar-cell-active'
            ) as HTMLElement).click();

            const normalizedMonth =
                fixture.componentInstance.selectedMonth()!;
            expect(normalizedMonth.getMonth()).toEqual(0);
        });

        it('should emit the selected year on cell clicked in multi-years view', () => {
            periodButton.click();
            fixture.detectChanges();

            expect(calendarInstance.currentView()).toBe(DateView.MULTI_YEARS);
            expect(calendarInstance.moment()).toEqual(
                new Date(2018, JAN, 31)
            );
            (calendarElement.querySelector(
                '.owl-dt-calendar-cell-active'
            ) as HTMLElement).click();

            fixture.detectChanges();

            const normalizedYear = fixture.componentInstance.selectedYear()!;
            expect(normalizedYear.getFullYear()).toEqual(2018);
        });

        it('should re-render when the i18n labels have changed', () => {
            const button = fixture.debugElement.nativeElement.querySelector(
                '.owl-dt-control-period-button'
            );

            TestBed.inject(OwlDateTimeIntl).labels.update(labels => ({
                ...labels,
                switchToMultiYearViewLabel: 'Go to multi-year view?'
            }));
            fixture.detectChanges();

            expect(button.getAttribute('aria-label')).toBe('Go to multi-year view?');
        });

        it('should set all buttons to be `type="button"`', () => {
            const invalidButtons = calendarElement.querySelectorAll(
                'button:not([type="button"])'
            );
            expect(invalidButtons.length).toBe(0);
        });

        describe('a11y', () => {
            describe('calendar body', () => {
                let calendarMainEl: HTMLElement;

                beforeEach(() => {
                    calendarMainEl = calendarElement.querySelector(
                        '.owl-dt-calendar-main'
                    ) as HTMLElement;
                    expect(calendarMainEl).not.toBeNull();

                    dispatchFakeEvent(calendarMainEl, 'focus');
                    fixture.detectChanges();
                });

                it('should initially set pickerMoment', () => {
                    expect(calendarInstance.moment()).toEqual(
                        new Date(2018, JAN, 31)
                    );
                });

                it('should make the calendar main focusable', () => {
                    expect(calendarMainEl.getAttribute('tabindex')).toBe('-1');
                });

                it('should not move focus to the active cell on init', () => {
                    const activeCell = calendarMainEl.querySelector(
                        '.owl-dt-calendar-cell-active'
                    ) as HTMLElement;

                    vi.spyOn(activeCell, 'focus');
                    fixture.detectChanges();

                    expect(activeCell.focus).not.toHaveBeenCalled();
                });

                it('should move focus to the active cell when the view changes', () => {
                    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
                    fixture.detectChanges();

                    expect(focus).not.toHaveBeenCalled();

                    calendarInstance.setView(DateView.MULTI_YEARS);
                    fixture.detectChanges();

                    // The active cell of the new view
                    const activeCell = calendarMainEl.querySelector(
                        'owl-date-time-multi-year-view .owl-dt-calendar-cell-active'
                    );
                    expect(activeCell).not.toBeNull();
                    expect(focus.mock.contexts).toContain(activeCell);
                    focus.mockRestore();
                });

                describe('year view', () => {
                    beforeEach(() => {
                        dispatchMouseEvent(periodButton, 'click');
                        fixture.detectChanges();

                        expect(calendarInstance.currentView()).toBe(
                            DateView.MULTI_YEARS
                        );

                        (calendarMainEl.querySelector(
                            '.owl-dt-calendar-cell-active'
                        ) as HTMLElement).click();
                        fixture.detectChanges();

                        expect(calendarInstance.currentView()).toBe(DateView.YEAR);
                    });

                    it('should return to month view on enter', () => {
                        const tableBodyEl = calendarMainEl.querySelector(
                            '.owl-dt-calendar-body'
                        ) as HTMLElement;

                        dispatchKeyboardEvent(
                            tableBodyEl,
                            'keydown',
                            'ArrowRight'
                        );
                        fixture.detectChanges();

                        dispatchKeyboardEvent(tableBodyEl, 'keydown', 'Enter');
                        fixture.detectChanges();

                        expect(calendarInstance.currentView()).toBe(DateView.MONTH);
                        expect(calendarInstance.moment()).toEqual(
                            new Date(2018, FEB, 28)
                        );
                        expect(testComponent.selected()).toBeNull();
                    });
                });

                describe('multi-years view', () => {
                    beforeEach(() => {
                        dispatchMouseEvent(periodButton, 'click');
                        fixture.detectChanges();

                        expect(calendarInstance.currentView()).toBe(
                            DateView.MULTI_YEARS
                        );
                    });

                    it('should return to year view on enter', () => {
                        const tableBodyEl = calendarMainEl.querySelector(
                            '.owl-dt-calendar-body'
                        ) as HTMLElement;

                        dispatchKeyboardEvent(
                            tableBodyEl,
                            'keydown',
                            'ArrowRight'
                        );
                        fixture.detectChanges();

                        dispatchKeyboardEvent(tableBodyEl, 'keydown', 'Enter');
                        fixture.detectChanges();

                        expect(calendarInstance.currentView()).toBe(DateView.YEAR);
                        expect(calendarInstance.moment()).toEqual(
                            new Date(2019, JAN, 31)
                        );
                        expect(testComponent.selected()).toBeNull();
                    });
                });
            });
        });
    });

    describe('first view', () => {
        function createCalendar(inputs: Record<string, unknown>): OwlCalendar<Date> {
            const fixture = TestBed.createComponent(OwlCalendar<Date>);
            fixture.componentRef.setInput('pickerMoment', new Date(2018, JAN, 31));
            for (const [name, value] of Object.entries(inputs)) {
                fixture.componentRef.setInput(name, value);
            }
            fixture.detectChanges();
            return fixture.componentInstance;
        }

        it('should open in the start view', () => {
            expect(createCalendar({}).currentView()).toBe(DateView.MONTH);
            expect(createCalendar({ startView: DateView.YEAR }).currentView()).toBe(DateView.YEAR);
        });

        it('should open in the year view with yearOnly', () => {
            expect(createCalendar({ yearOnly: true }).currentView()).toBe(DateView.YEAR);
            expect(createCalendar({ yearOnly: true, startView: DateView.MULTI_YEARS }).currentView())
                .toBe(DateView.MULTI_YEARS);
        });

        it('should open in the multi-year view with multiyearOnly', () => {
            expect(createCalendar({ multiyearOnly: true }).currentView()).toBe(DateView.MULTI_YEARS);
            expect(createCalendar({ multiyearOnly: true, startView: DateView.YEAR }).currentView())
                .toBe(DateView.MULTI_YEARS);
        });

        // The date that the views give has the day and the time of the picker moment
        function selectedOf(calendar: OwlCalendar<Date>, view: DateViewType): Date[] {
            const selected: Date[] = [];
            calendar.selectedChange.subscribe(date => selected.push(date));
            calendar.goToDateInView(new Date(2019, MAR, 31, 10, 30, 15), view);
            return selected;
        }

        it('should select the first day of the month picked with yearOnly', () => {
            const calendar = createCalendar({ yearOnly: true });

            expect(selectedOf(calendar, DateView.MONTH)).toEqual([new Date(2019, MAR, 1)]);
            expect(calendar.currentView()).toBe(DateView.YEAR);
        });

        it('should select the first day of the year picked with multiyearOnly', () => {
            const calendar = createCalendar({ multiyearOnly: true });

            expect(selectedOf(calendar, DateView.YEAR)).toEqual([new Date(2019, JAN, 1)]);
            expect(calendar.currentView()).toBe(DateView.MULTI_YEARS);
        });

        it('should go to the view of the days of the picked month without yearOnly', () => {
            const calendar = createCalendar({ startView: DateView.YEAR });

            expect(selectedOf(calendar, DateView.MONTH)).toEqual([]);
            expect(calendar.currentView()).toBe(DateView.MONTH);
            expect(calendar.moment()).toEqual(new Date(2019, MAR, 31, 10, 30, 15));
        });
    });

    describe('calendar with Calendar Weeks', () => {
        let fixture: ComponentFixture<CalendarWithCalendarWeeks>;
        let testComponent: CalendarWithCalendarWeeks;
        let calendarInstance: OwlCalendar<Date>;

        beforeEach(() => {
            fixture = TestBed.createComponent(CalendarWithCalendarWeeks);

            const calendarDebugElement = fixture.debugElement.query(
                By.directive(OwlCalendar)
            );
            calendarInstance = calendarDebugElement.componentInstance;
            testComponent = fixture.componentInstance;
            
            fixture.detectChanges();
        });

        it('should show calendar weeks when attribute showCalendarWeeks in true', () => {
             // Check the initial value is false
            expect(calendarInstance.showCalendarWeeks()).toBe(false);
            testComponent.showCalendarWeeks.set(true);
            fixture.detectChanges(); // Trigger change detection to apply the new value
            // Now check if the calendarInstance reflects this change
            expect(calendarInstance.showCalendarWeeks()).toBe(true);
        });

        it('should show calendar weeks classes only when attribute showCalendarWeeks in true', () => {
             // Check the initial value is false
            expect(calendarInstance.showCalendarWeeks()).toBe(false);

            // Verify classes are not present initially
            let weekNumberElement = fixture.debugElement.nativeElement.querySelector('.week-number');
            let owlCalendarWeeksElement = fixture.debugElement.nativeElement.querySelector('.owl-calendar-weeks');
            expect(weekNumberElement).toBeNull();
            expect(owlCalendarWeeksElement).toBeNull();

            // Set showCalendarWeeks to true
            testComponent.showCalendarWeeks.set(true);
            fixture.detectChanges(); // Trigger change detection to apply the new value

            // Now check if the calendarInstance reflects this change
            expect(calendarInstance.showCalendarWeeks()).toBe(true);

            // Verify classes are present after the change
            weekNumberElement = fixture.debugElement.nativeElement.querySelector('.week-number');
            owlCalendarWeeksElement = fixture.debugElement.nativeElement.querySelector('.owl-calendar-weeks');
            expect(weekNumberElement).toBeTruthy();
            expect(owlCalendarWeeksElement).toBeTruthy();
        });
    });

    describe('calendar with min and max', () => {
        let fixture: ComponentFixture<CalendarWithMinMax>;
        let testComponent: CalendarWithMinMax;
        let calendarElement: HTMLElement;
        let calendarInstance: OwlCalendar<Date>;

        beforeEach(() => {
            fixture = TestBed.createComponent(CalendarWithMinMax);
            fixture.detectChanges();

            const calendarDebugElement = fixture.debugElement.query(
                By.directive(OwlCalendar)
            );
            calendarElement = calendarDebugElement.nativeElement;

            calendarInstance = calendarDebugElement.componentInstance;
            testComponent = fixture.componentInstance;
        });

        /** The cells of the current view that are disabled */
        function disabledCells(): string[] {
            return Array.from(
                calendarElement.querySelectorAll('.owl-dt-calendar-cell-disabled')
            ).map(cell => cell.textContent.trim());
        }

        function showYearView(): void {
            (calendarElement.querySelector('.owl-dt-control-period-button') as HTMLElement).click();
            fixture.detectChanges();
            (calendarElement.querySelector('.owl-dt-calendar-cell-active') as HTMLElement).click();
            fixture.detectChanges();
            expect(calendarInstance.currentView()).toBe(DateView.YEAR);
        }

        function showMultiYearView(): void {
            (calendarElement.querySelector('.owl-dt-control-period-button') as HTMLElement).click();
            fixture.detectChanges();
            expect(calendarInstance.currentView()).toBe(DateView.MULTI_YEARS);
        }

        it('should re-render the month view when the minDate changes', () => {
            expect(disabledCells()).toEqual([]);

            testComponent.minDate.set(new Date(2018, JAN, 3));
            fixture.detectChanges();

            // The 2 days of January before the min, the last days of December shown before them
            expect(disabledCells()).toEqual(['31', '1', '2']);
        });

        it('should re-render the month view when the maxDate changes', () => {
            testComponent.maxDate.set(new Date(2018, JAN, 31));
            fixture.detectChanges();

            // The days of February shown after January
            expect(disabledCells().length).toBe(10);
        });

        it('should re-render the year view when the minDate changes', () => {
            showYearView();
            expect(disabledCells()).toEqual([]);

            testComponent.minDate.set(new Date(2018, MAR, 1));
            fixture.detectChanges();

            expect(disabledCells().length).toBe(2);
        });

        it('should re-render the year view when the maxDate changes', () => {
            showYearView();

            testComponent.maxDate.set(new Date(2018, OCT, 31));
            fixture.detectChanges();

            expect(disabledCells().length).toBe(2);
        });

        it('should re-render the multi-years view when the minDate changes', () => {
            showMultiYearView();
            const before = disabledCells().length;

            testComponent.minDate.set(new Date(2018, JAN, 1));
            fixture.detectChanges();

            expect(disabledCells().length).toBeGreaterThan(before);
            expect(disabledCells()).toContain('2017');
        });

        it('should re-render the multi-years view when the maxDate changes', () => {
            showMultiYearView();
            const before = disabledCells().length;

            testComponent.maxDate.set(new Date(2018, DEC, 31));
            fixture.detectChanges();

            expect(disabledCells().length).toBeGreaterThan(before);
            expect(disabledCells()).toContain('2019');
        });
    });

    describe('calendar with date filter', () => {
        let fixture: ComponentFixture<CalendarWithDateFilter>;
        let testComponent: CalendarWithDateFilter;
        let calendarElement: HTMLElement;

        beforeEach(() => {
            fixture = TestBed.createComponent(CalendarWithDateFilter);
            fixture.detectChanges();

            const calendarDebugElement = fixture.debugElement.query(
                By.directive(OwlCalendar)
            );
            calendarElement = calendarDebugElement.nativeElement;
            testComponent = fixture.componentInstance;
        });

        it('should disable and prevent selection of filtered dates', () => {
            const monthCell = calendarElement.querySelector(
                '[aria-label="January 2, 2018"]'
            );
            expect(testComponent.selected()).toBeFalsy();

            (monthCell as HTMLElement).click();
            fixture.detectChanges();

            expect(testComponent.selected()).toEqual(new Date(2018, JAN, 2));
        });
    });
});

@Component({
    template: `
        <owl-date-time-calendar
                [(selected)]="selected"
                [selectMode]="selectMode()"
                [pickerMoment]="pickerMoment()"
                (monthSelected)="selectedMonth.set($event)"
                (yearSelected)="selectedYear.set($event)" />
    `,
    imports: [OWL_DATE_TIME_IMPORTS]
})
class StandardCalendar {
    readonly selectMode = signal<SelectMode>('single');
    readonly selected = signal<Date | null>(null);
    readonly selectedYear = signal<Date | null>(null);
    readonly selectedMonth = signal<Date | null>(null);
    readonly pickerMoment = signal(new Date(2018, JAN, 31));
}

@Component({
    template: `
        <owl-date-time-calendar [selectMode]="selectMode()"
                                [pickerMoment]="pickerMoment()"
                                [minDate]="minDate()"
                                [maxDate]="maxDate()" />
    `,
    imports: [OWL_DATE_TIME_IMPORTS]
})
class CalendarWithMinMax {
    readonly selectMode = signal<SelectMode>('single');
    readonly minDate = signal(new Date(2016, JAN, 1));
    readonly maxDate = signal(new Date(2019, JAN, 1));
    readonly pickerMoment = signal(new Date(2018, JAN, 31));
}

@Component({
    template: `
        <owl-date-time-calendar [selectMode]="selectMode()"
                                [pickerMoment]="pickerMoment()"
                                [showCalendarWeeks]="showCalendarWeeks()" />
    `,
    imports: [OWL_DATE_TIME_IMPORTS]
})
class CalendarWithCalendarWeeks {
    readonly selectMode = signal<SelectMode>('single');
    readonly showCalendarWeeks = signal(false);
    readonly pickerMoment = signal(new Date(2018, JAN, 31));
}

@Component({
    template: `
        <owl-date-time-calendar [(selected)]="selected"
                                [selectMode]="selectMode()"
                                [pickerMoment]="pickerMoment()"
                                [dateFilter]="dateFilter" />
    `,
    imports: [OWL_DATE_TIME_IMPORTS]
})
class CalendarWithDateFilter {
    readonly selectMode = signal<SelectMode>('single');
    readonly selected = signal<Date | null>(null);
    readonly pickerMoment = signal(new Date(2018, JAN, 31));

    dateFilter(date: Date) {
        return !(date.getDate() % 2) && date.getMonth() !== NOV;
    }
}
