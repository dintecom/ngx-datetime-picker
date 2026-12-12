import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
    DEC,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    dispatchMouseEvent,
    FEB,
    fields,
    JAN,
    MAR,
    NGX_DATE_TIME_IMPORTS,
    NOV,
    OCT,
} from '../../test-helpers';
import { NgxDateTimeFields } from '../utils/date-fields';
import { DateTimeAdapter } from './adapters/date-time-adapter';
import { provideNgxNativeDateAdapter } from './adapters/native-date/provide-native-date-adapter';
import { NgxCalendar } from './calendar';
import { NgxCalendarView, NgxSelectMode } from './date-time-base';
import { NgxDateTimeIntl } from './date-time-intl';

describe('NgxCalendar', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                StandardCalendar,
                CalendarWithCalendarWeeks,
                CalendarWithMinMax,
                CalendarWithDateFilter,
            ],
            providers: [provideNgxNativeDateAdapter()],
        });
    });

    describe('standard calendar', () => {
        let fixture: ComponentFixture<StandardCalendar>;
        let testComponent: StandardCalendar;
        let calendarElement: HTMLElement;
        let periodButton: HTMLElement;
        let calendarInstance: NgxCalendar;

        beforeEach(() => {
            fixture = TestBed.createComponent(StandardCalendar);
            fixture.detectChanges();

            const calendarDebugElement = fixture.debugElement.query(By.directive(NgxCalendar));
            calendarElement = calendarDebugElement.nativeElement;

            periodButton = calendarElement.querySelector(
                '.ngx-dt-control-period-button',
            ) as HTMLElement;
            calendarInstance = calendarDebugElement.componentInstance;
            testComponent = fixture.componentInstance;
        });

        it('should be in month view with specified month active', () => {
            expect(calendarInstance.currentView()).toBe(NgxCalendarView.MONTH);
            expect(calendarInstance.moment()).toEqual(fields(2018, JAN, 31));
        });

        it('should select date in month view', () => {
            const monthCell = calendarElement.querySelector('[aria-label="January 31, 2018"]');
            (monthCell as HTMLElement).click();

            fixture.detectChanges();
            expect(calendarInstance.currentView()).toBe(NgxCalendarView.MONTH);
            expect(testComponent.selected()).toEqual(fields(2018, JAN, 31));
        });

        it('should emit the selected month on cell clicked in year view', () => {
            periodButton.click();
            fixture.detectChanges();

            expect(calendarInstance.currentView()).toBe(NgxCalendarView.MULTI_YEAR);
            expect(calendarInstance.moment()).toEqual(fields(2018, JAN, 31));

            (calendarElement.querySelector('.ngx-dt-calendar-cell-active') as HTMLElement).click();

            fixture.detectChanges();

            expect(calendarInstance.currentView()).toBe(NgxCalendarView.YEAR);

            (calendarElement.querySelector('.ngx-dt-calendar-cell-active') as HTMLElement).click();

            const normalizedMonth = fixture.componentInstance.selectedMonth()!;
            expect(normalizedMonth.month).toEqual(0);
        });

        it('should emit the selected year on cell clicked in multi-years view', () => {
            periodButton.click();
            fixture.detectChanges();

            expect(calendarInstance.currentView()).toBe(NgxCalendarView.MULTI_YEAR);
            expect(calendarInstance.moment()).toEqual(fields(2018, JAN, 31));
            (calendarElement.querySelector('.ngx-dt-calendar-cell-active') as HTMLElement).click();

            fixture.detectChanges();

            const normalizedYear = fixture.componentInstance.selectedYear()!;
            expect(normalizedYear.year).toEqual(2018);
        });

        it('should re-render when the i18n labels have changed', () => {
            const button = fixture.debugElement.nativeElement.querySelector(
                '.ngx-dt-control-period-button',
            );

            TestBed.inject(NgxDateTimeIntl).labels.update(labels => ({
                ...labels,
                switchToMultiYearViewLabel: 'Go to multi-year view?',
            }));
            fixture.detectChanges();

            expect(button.getAttribute('aria-label')).toBe('Go to multi-year view?');
        });

        it('should write the period in the locale of the adapter', () => {
            expect(periodButton.textContent.trim()).toBe('Jan 2018');

            TestBed.inject(DateTimeAdapter).setLocale('fr');
            fixture.detectChanges();

            expect(periodButton.textContent.trim()).toBe('janv. 2018');
        });

        it('should describe the period button and label the grid with the period text', () => {
            const period = calendarElement.querySelector(
                '.ngx-hidden-accessible[aria-live="polite"]',
            )!;
            const labelOfGrid = () =>
                calendarElement
                    .querySelector('table[role="grid"]')!
                    .getAttribute('aria-labelledby');

            expect(period.id).toBeTruthy();
            expect(period.textContent.trim()).toBe('Jan 2018');
            expect(periodButton.getAttribute('aria-describedby')).toBe(period.id);
            expect(labelOfGrid()).toBe(period.id);

            periodButton.click();
            fixture.detectChanges();

            expect(period.textContent.trim()).toBe('2018');
            expect(labelOfGrid()).toBe(period.id);
        });

        it('should set all buttons to be `type="button"`', () => {
            const invalidButtons = calendarElement.querySelectorAll('button:not([type="button"])');
            expect(invalidButtons.length).toBe(0);
        });

        describe('a11y', () => {
            describe('calendar body', () => {
                let calendarMainEl: HTMLElement;

                beforeEach(() => {
                    calendarMainEl = calendarElement.querySelector(
                        '.ngx-dt-calendar-main',
                    ) as HTMLElement;
                    expect(calendarMainEl).not.toBeNull();

                    dispatchFakeEvent(calendarMainEl, 'focus');
                    fixture.detectChanges();
                });

                it('should initially set pickerMoment', () => {
                    expect(calendarInstance.moment()).toEqual(fields(2018, JAN, 31));
                });

                it('should make the calendar main focusable', () => {
                    expect(calendarMainEl.getAttribute('tabindex')).toBe('-1');
                });

                it('should not move focus to the active cell on init', () => {
                    const activeCell = calendarMainEl.querySelector(
                        '.ngx-dt-calendar-cell-active',
                    ) as HTMLElement;

                    vi.spyOn(activeCell, 'focus');
                    fixture.detectChanges();

                    expect(activeCell.focus).not.toHaveBeenCalled();
                });

                it('should move focus to the active cell when the view changes', () => {
                    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
                    fixture.detectChanges();

                    expect(focus).not.toHaveBeenCalled();

                    calendarInstance.setView(NgxCalendarView.MULTI_YEAR);
                    fixture.detectChanges();

                    // The active cell of the new view
                    const activeCell = calendarMainEl.querySelector(
                        'ngx-date-time-multi-year-view .ngx-dt-calendar-cell-active',
                    );
                    expect(activeCell).not.toBeNull();
                    expect(focus.mock.contexts).toContain(activeCell);
                    focus.mockRestore();
                });

                describe('year view', () => {
                    beforeEach(() => {
                        dispatchMouseEvent(periodButton, 'click');
                        fixture.detectChanges();

                        expect(calendarInstance.currentView()).toBe(NgxCalendarView.MULTI_YEAR);

                        (
                            calendarMainEl.querySelector(
                                '.ngx-dt-calendar-cell-active',
                            ) as HTMLElement
                        ).click();
                        fixture.detectChanges();

                        expect(calendarInstance.currentView()).toBe(NgxCalendarView.YEAR);
                    });

                    it('should return to month view on enter', () => {
                        const tableBodyEl = calendarMainEl.querySelector(
                            '.ngx-dt-calendar-body',
                        ) as HTMLElement;

                        dispatchKeyboardEvent(tableBodyEl, 'keydown', 'ArrowRight');
                        fixture.detectChanges();

                        dispatchKeyboardEvent(tableBodyEl, 'keydown', 'Enter');
                        fixture.detectChanges();

                        expect(calendarInstance.currentView()).toBe(NgxCalendarView.MONTH);
                        expect(calendarInstance.moment()).toEqual(fields(2018, FEB, 28));
                        expect(testComponent.selected()).toBeNull();
                    });
                });

                describe('multi-years view', () => {
                    beforeEach(() => {
                        dispatchMouseEvent(periodButton, 'click');
                        fixture.detectChanges();

                        expect(calendarInstance.currentView()).toBe(NgxCalendarView.MULTI_YEAR);
                    });

                    it('should return to year view on enter', () => {
                        const tableBodyEl = calendarMainEl.querySelector(
                            '.ngx-dt-calendar-body',
                        ) as HTMLElement;

                        dispatchKeyboardEvent(tableBodyEl, 'keydown', 'ArrowRight');
                        fixture.detectChanges();

                        dispatchKeyboardEvent(tableBodyEl, 'keydown', 'Enter');
                        fixture.detectChanges();

                        expect(calendarInstance.currentView()).toBe(NgxCalendarView.YEAR);
                        expect(calendarInstance.moment()).toEqual(fields(2019, JAN, 31));
                        expect(testComponent.selected()).toBeNull();
                    });
                });
            });
        });
    });

    describe('first view', () => {
        function createCalendar(inputs: Record<string, unknown>): NgxCalendar {
            const fixture = TestBed.createComponent(NgxCalendar);
            fixture.componentRef.setInput('pickerMoment', fields(2018, JAN, 31));
            for (const [name, value] of Object.entries(inputs)) {
                fixture.componentRef.setInput(name, value);
            }
            fixture.detectChanges();
            return fixture.componentInstance;
        }

        it('should open in the start view', () => {
            expect(createCalendar({}).currentView()).toBe(NgxCalendarView.MONTH);
            expect(createCalendar({ startView: NgxCalendarView.YEAR }).currentView()).toBe(
                NgxCalendarView.YEAR,
            );
        });

        it('should open in the year view with yearOnly', () => {
            expect(createCalendar({ yearOnly: true }).currentView()).toBe(NgxCalendarView.YEAR);
            expect(
                createCalendar({
                    yearOnly: true,
                    startView: NgxCalendarView.MULTI_YEAR,
                }).currentView(),
            ).toBe(NgxCalendarView.MULTI_YEAR);
        });

        it('should open in the multi-year view with multiYearOnly', () => {
            expect(createCalendar({ multiYearOnly: true }).currentView()).toBe(
                NgxCalendarView.MULTI_YEAR,
            );
            expect(
                createCalendar({
                    multiYearOnly: true,
                    startView: NgxCalendarView.YEAR,
                }).currentView(),
            ).toBe(NgxCalendarView.MULTI_YEAR);
        });

        // The date that the views give has the day and the time of the picker moment
        function selectedOf(calendar: NgxCalendar, view: NgxCalendarView): NgxDateTimeFields[] {
            const selected: NgxDateTimeFields[] = [];
            calendar.selectedChange.subscribe(date => selected.push(date));
            calendar.goToDateInView(fields(2019, MAR, 31, 10, 30, 15), view);
            return selected;
        }

        it('should select the first day of the month picked with yearOnly', () => {
            const calendar = createCalendar({ yearOnly: true });

            expect(selectedOf(calendar, NgxCalendarView.MONTH)).toEqual([fields(2019, MAR, 1)]);
            expect(calendar.currentView()).toBe(NgxCalendarView.YEAR);
        });

        it('should select the first day of the year picked with multiYearOnly', () => {
            const calendar = createCalendar({ multiYearOnly: true });

            expect(selectedOf(calendar, NgxCalendarView.YEAR)).toEqual([fields(2019, JAN, 1)]);
            expect(calendar.currentView()).toBe(NgxCalendarView.MULTI_YEAR);
        });

        it('should show the period of multiYearOnly as a text: it has no other view to switch to', () => {
            const fixture = TestBed.createComponent(NgxCalendar);
            fixture.componentRef.setInput('pickerMoment', fields(2018, JAN, 31));
            fixture.componentRef.setInput('multiYearOnly', true);
            fixture.detectChanges();
            const element: HTMLElement = fixture.nativeElement;

            expect(element.querySelector('.ngx-dt-control-period-button')).toBeNull();
            const text = element.querySelector('.ngx-dt-control-period-text')!;
            expect(text.textContent.trim()).toBe('2018');
            expect(text.getAttribute('aria-hidden')).toBe('true');
        });

        it('should name the period button after the view it switches to', () => {
            const fixture = TestBed.createComponent(NgxCalendar);
            fixture.componentRef.setInput('pickerMoment', fields(2018, JAN, 31));
            fixture.componentRef.setInput('yearOnly', true);
            fixture.detectChanges();
            const button = (): HTMLButtonElement =>
                fixture.nativeElement.querySelector('.ngx-dt-control-period-button');

            // The months of yearOnly switch to the years, the years back to the months
            expect(button().getAttribute('aria-label')).toBe('Choose month and year');
            button().click();
            fixture.detectChanges();
            expect(fixture.componentInstance.currentView()).toBe(NgxCalendarView.MULTI_YEAR);
            expect(button().getAttribute('aria-label')).toBe('Change to month view');
        });

        it('should go to the view of the days of the picked month without yearOnly', () => {
            const calendar = createCalendar({ startView: NgxCalendarView.YEAR });

            expect(selectedOf(calendar, NgxCalendarView.MONTH)).toEqual([]);
            expect(calendar.currentView()).toBe(NgxCalendarView.MONTH);
            expect(calendar.moment()).toEqual(fields(2019, MAR, 31, 10, 30, 15));
        });
    });

    describe('calendar with Calendar Weeks', () => {
        let fixture: ComponentFixture<CalendarWithCalendarWeeks>;
        let testComponent: CalendarWithCalendarWeeks;
        let calendarInstance: NgxCalendar;

        beforeEach(() => {
            fixture = TestBed.createComponent(CalendarWithCalendarWeeks);

            const calendarDebugElement = fixture.debugElement.query(By.directive(NgxCalendar));
            calendarInstance = calendarDebugElement.componentInstance;
            testComponent = fixture.componentInstance;

            fixture.detectChanges();
        });

        it('should show calendar weeks when attribute showCalendarWeeks in true', () => {
            expect(calendarInstance.showCalendarWeeks()).toBe(false);
            testComponent.showCalendarWeeks.set(true);
            fixture.detectChanges();
            expect(calendarInstance.showCalendarWeeks()).toBe(true);
        });

        it('should show calendar weeks classes only when attribute showCalendarWeeks in true', () => {
            expect(calendarInstance.showCalendarWeeks()).toBe(false);

            let weekNumberElement = fixture.debugElement.nativeElement.querySelector(
                '.ngx-dt-calendar-row-header',
            );
            let ngxCalendarWeeksElement =
                fixture.debugElement.nativeElement.querySelector('.ngx-calendar-weeks');
            expect(weekNumberElement).toBeNull();
            expect(ngxCalendarWeeksElement).toBeNull();

            testComponent.showCalendarWeeks.set(true);
            fixture.detectChanges();

            expect(calendarInstance.showCalendarWeeks()).toBe(true);

            weekNumberElement = fixture.debugElement.nativeElement.querySelector(
                '.ngx-dt-calendar-row-header',
            );
            ngxCalendarWeeksElement =
                fixture.debugElement.nativeElement.querySelector('.ngx-calendar-weeks');
            expect(weekNumberElement).toBeTruthy();
            expect(ngxCalendarWeeksElement).toBeTruthy();
        });
    });

    describe('calendar with min and max', () => {
        let fixture: ComponentFixture<CalendarWithMinMax>;
        let testComponent: CalendarWithMinMax;
        let calendarElement: HTMLElement;
        let calendarInstance: NgxCalendar;

        beforeEach(() => {
            fixture = TestBed.createComponent(CalendarWithMinMax);
            fixture.detectChanges();

            const calendarDebugElement = fixture.debugElement.query(By.directive(NgxCalendar));
            calendarElement = calendarDebugElement.nativeElement;

            calendarInstance = calendarDebugElement.componentInstance;
            testComponent = fixture.componentInstance;
        });

        /** The cells of the current view that are disabled */
        function disabledCells(): string[] {
            return Array.from(
                calendarElement.querySelectorAll('.ngx-dt-calendar-cell-disabled'),
            ).map(cell => cell.textContent.trim());
        }

        function showYearView(): void {
            (calendarElement.querySelector('.ngx-dt-control-period-button') as HTMLElement).click();
            fixture.detectChanges();
            (calendarElement.querySelector('.ngx-dt-calendar-cell-active') as HTMLElement).click();
            fixture.detectChanges();
            expect(calendarInstance.currentView()).toBe(NgxCalendarView.YEAR);
        }

        function showMultiYearView(): void {
            (calendarElement.querySelector('.ngx-dt-control-period-button') as HTMLElement).click();
            fixture.detectChanges();
            expect(calendarInstance.currentView()).toBe(NgxCalendarView.MULTI_YEAR);
        }

        it('should re-render the month view when the minDate changes', () => {
            expect(disabledCells()).toEqual([]);

            testComponent.minDate.set(fields(2018, JAN, 3));
            fixture.detectChanges();

            // The 2 days of January before the min, the last days of December shown before them
            expect(disabledCells()).toEqual(['31', '1', '2']);
        });

        it('should re-render the month view when the maxDate changes', () => {
            testComponent.maxDate.set(fields(2018, JAN, 31));
            fixture.detectChanges();

            // The days of February shown after January
            expect(disabledCells().length).toBe(10);
        });

        it('should re-render the year view when the minDate changes', () => {
            showYearView();
            expect(disabledCells()).toEqual([]);

            testComponent.minDate.set(fields(2018, MAR, 1));
            fixture.detectChanges();

            expect(disabledCells().length).toBe(2);
        });

        it('should re-render the year view when the maxDate changes', () => {
            showYearView();

            testComponent.maxDate.set(fields(2018, OCT, 31));
            fixture.detectChanges();

            expect(disabledCells().length).toBe(2);
        });

        it('should re-render the multi-years view when the minDate changes', () => {
            showMultiYearView();
            const before = disabledCells().length;

            testComponent.minDate.set(fields(2018, JAN, 1));
            fixture.detectChanges();

            expect(disabledCells().length).toBeGreaterThan(before);
            expect(disabledCells()).toContain('2017');
        });

        it('should re-render the multi-years view when the maxDate changes', () => {
            showMultiYearView();
            const before = disabledCells().length;

            testComponent.maxDate.set(fields(2018, DEC, 31));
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

            const calendarDebugElement = fixture.debugElement.query(By.directive(NgxCalendar));
            calendarElement = calendarDebugElement.nativeElement;
            testComponent = fixture.componentInstance;
        });

        it('should disable and prevent selection of filtered dates', () => {
            const monthCell = calendarElement.querySelector('[aria-label="January 2, 2018"]');
            expect(testComponent.selected()).toBeFalsy();

            (monthCell as HTMLElement).click();
            fixture.detectChanges();

            expect(testComponent.selected()).toEqual(fields(2018, JAN, 2));
        });
    });
});

@Component({
    template: `
        <ngx-date-time-calendar
            [(selected)]="selected"
            [selectMode]="selectMode()"
            [pickerMoment]="pickerMoment()"
            (monthSelected)="selectedMonth.set($event)"
            (yearSelected)="selectedYear.set($event)"
        />
    `,
    imports: [NGX_DATE_TIME_IMPORTS],
})
class StandardCalendar {
    readonly selectMode = signal<NgxSelectMode>('single');
    readonly selected = signal<NgxDateTimeFields | null>(null);
    readonly selectedYear = signal<NgxDateTimeFields | null>(null);
    readonly selectedMonth = signal<NgxDateTimeFields | null>(null);
    readonly pickerMoment = signal(fields(2018, JAN, 31));
}

@Component({
    template: `
        <ngx-date-time-calendar
            [selectMode]="selectMode()"
            [pickerMoment]="pickerMoment()"
            [minDate]="minDate()"
            [maxDate]="maxDate()"
        />
    `,
    imports: [NGX_DATE_TIME_IMPORTS],
})
class CalendarWithMinMax {
    readonly selectMode = signal<NgxSelectMode>('single');
    readonly minDate = signal(fields(2016, JAN, 1));
    readonly maxDate = signal(fields(2019, JAN, 1));
    readonly pickerMoment = signal(fields(2018, JAN, 31));
}

@Component({
    template: `
        <ngx-date-time-calendar
            [selectMode]="selectMode()"
            [pickerMoment]="pickerMoment()"
            [showCalendarWeeks]="showCalendarWeeks()"
        />
    `,
    imports: [NGX_DATE_TIME_IMPORTS],
})
class CalendarWithCalendarWeeks {
    readonly selectMode = signal<NgxSelectMode>('single');
    readonly showCalendarWeeks = signal(false);
    readonly pickerMoment = signal(fields(2018, JAN, 31));
}

@Component({
    template: `
        <ngx-date-time-calendar
            [(selected)]="selected"
            [selectMode]="selectMode()"
            [pickerMoment]="pickerMoment()"
            [dateFilter]="dateFilter"
        />
    `,
    imports: [NGX_DATE_TIME_IMPORTS],
})
class CalendarWithDateFilter {
    readonly selectMode = signal<NgxSelectMode>('single');
    readonly selected = signal<NgxDateTimeFields | null>(null);
    readonly pickerMoment = signal(fields(2018, JAN, 31));

    dateFilter(date: NgxDateTimeFields) {
        return !(date.date % 2) && date.month !== NOV;
    }
}
