import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import {
    DEC,
    dispatchFakeEvent,
    FEB,
    fields,
    JAN,
    MAR,
    NGX_DATE_TIME_IMPORTS,
} from '../../test-helpers';
import { provideNgxNativeDateAdapter } from './adapters/native-date/provide-native-date-adapter';
import { GregorianCalendar } from './calendars/gregorian/gregorian-calendar';
import { NgxPickerType, NgxSelectMode } from './date-time-base';
import { NgxDateTimeContainer } from './date-time-container';
import { earliestRangeStart, latestRangeEnd, NgxDateTimeDuration } from './date-time-duration';
import { NgxDateTimeInline } from './date-time-inline';
import { NgxDateTimeRange } from './date-time-range';

describe('maxRange', () => {
    describe('the bounds of a range', () => {
        const calendar = new GregorianCalendar();
        const days = { dayOnly: true, seconds: false };
        const seconds = { dayOnly: false, seconds: true };
        const minutes = { dayOnly: false, seconds: false };

        it('should end a range of days at the end of its last day, without the time of the duration', () => {
            const from = fields(2026, MAR, 1, 10, 30);

            // The day of the 'from' is one of the days: 7 days are March 1 to March 7
            expect(latestRangeEnd(calendar, from, { days: 7 }, days)).toEqual(
                fields(2026, MAR, 7, 23, 59, 59),
            );
            expect(latestRangeEnd(calendar, from, { days: 3, hours: 12 }, days)).toEqual(
                fields(2026, MAR, 3, 23, 59, 59),
            );
            expect(latestRangeEnd(calendar, fields(2026, JAN, 1), { months: 12 }, days)).toEqual(
                fields(2026, DEC, 31, 23, 59, 59),
            );
            // Less than a day: the day of the 'from'
            expect(latestRangeEnd(calendar, from, {}, days)).toEqual(
                fields(2026, MAR, 1, 23, 59, 59),
            );
        });

        it('should end a range of three and a half days 84 hours on the clock later', () => {
            const from = fields(2026, MAR, 1, 10, 0, 20);

            expect(latestRangeEnd(calendar, from, { days: 3, hours: 12 }, seconds)).toEqual(
                fields(2026, MAR, 4, 22, 0, 20),
            );
            // Without the seconds in the picker, to the end of the minute it shows
            expect(latestRangeEnd(calendar, from, { days: 3, hours: 12 }, minutes)).toEqual(
                fields(2026, MAR, 4, 22, 0, 59),
            );
        });

        it('should add the months of the calendar, to the last day of a shorter month', () => {
            expect(
                latestRangeEnd(calendar, fields(2026, JAN, 31), { months: 1, days: 2 }, days),
            ).toEqual(fields(2026, MAR, 1, 23, 59, 59));
            expect(latestRangeEnd(calendar, fields(2024, FEB, 29), { years: 1 }, days)).toEqual(
                fields(2025, FEB, 27, 23, 59, 59),
            );
        });

        it('should start a range at the first date whose range reaches its end', () => {
            expect(
                earliestRangeStart(calendar, fields(2026, MAR, 4, 22), { days: 3 }, days),
            ).toEqual(fields(2026, MAR, 2));
            expect(
                earliestRangeStart(
                    calendar,
                    fields(2026, MAR, 4, 22),
                    { days: 3, hours: 12 },
                    seconds,
                ),
            ).toEqual(fields(2026, MAR, 1, 10));
            // A month from February 28 ends on March 27: a month to March 28 starts on March 1
            expect(
                earliestRangeStart(calendar, fields(2026, MAR, 28), { months: 1 }, days),
            ).toEqual(fields(2026, MAR, 1));
            expect(
                earliestRangeStart(calendar, fields(2026, MAR, 27), { months: 1 }, days),
            ).toEqual(fields(2026, FEB, 28));
        });

        it('should take a part that is not a positive number as 0', () => {
            const duration = { days: -5, months: NaN } as NgxDateTimeDuration;

            expect(latestRangeEnd(calendar, fields(2026, MAR, 1), duration, days)).toEqual(
                fields(2026, MAR, 1, 23, 59, 59),
            );
            expect(earliestRangeStart(calendar, fields(2026, MAR, 1), duration, days)).toEqual(
                fields(2026, MAR, 1),
            );
        });
    });

    describe('in the picker', () => {
        let fixture: ComponentFixture<InlineRange>;
        let component: InlineRange;

        function create(setup: (component: InlineRange) => void): void {
            TestBed.configureTestingModule({
                imports: [InlineRange],
                providers: [provideNgxNativeDateAdapter()],
            });
            fixture = TestBed.createComponent(InlineRange);
            component = fixture.componentInstance;
            setup(component);
            fixture.detectChanges();
        }

        /** The days of the shown month */
        function cells(): HTMLElement[] {
            const element: HTMLElement = fixture.nativeElement;
            return [...element.querySelectorAll<HTMLElement>('.ngx-dt-calendar-cell')].filter(
                cell => !cell.querySelector('.ngx-dt-calendar-cell-out'),
            );
        }

        /** The days of the shown month that can be selected */
        function enabledDays(): number[] {
            return cells()
                .filter(cell => !cell.classList.contains('ngx-dt-calendar-cell-disabled'))
                .map(cell => Number(cell.textContent.trim()));
        }

        function clickDay(day: number): void {
            cells()
                .find(cell => Number(cell.textContent.trim()) === day)!
                .click();
            fixture.detectChanges();
        }

        function range(from: number, to: number): number[] {
            return Array.from({ length: to - from + 1 }, (_, index) => from + index);
        }

        it("should disable the days after the longest range in the picker of the 'to'", () => {
            create(c => {
                c.selectMode.set('rangeTo');
                c.values.set([new Date(2026, MAR, 10), null]);
            });

            // Three days with the one of the 'from'. The days before it start another range: they stay
            expect(enabledDays()).toEqual(range(1, 12));

            clickDay(12);
            expect(component.values()).toEqual([new Date(2026, MAR, 10), new Date(2026, MAR, 12)]);

            clickDay(13);
            expect(component.values()[1]).toEqual(new Date(2026, MAR, 12));
        });

        it("should disable the days before the longest range in the picker of the 'from'", () => {
            create(c => {
                c.selectMode.set('rangeFrom');
                c.values.set([null, new Date(2026, MAR, 10)]);
            });

            expect(enabledDays()).toEqual(range(8, 31));
        });

        it("should bound the 'to' of the range mode after the 'from' is selected only", () => {
            create(c => c.selectMode.set('range'));
            expect(enabledDays()).toEqual(range(1, 31));

            clickDay(10);
            expect(enabledDays()).toEqual(range(1, 12));

            // With both ends a day starts a new range: all the days are back
            clickDay(12);
            expect(component.values()).toEqual([new Date(2026, MAR, 10), new Date(2026, MAR, 12)]);
            expect(enabledDays()).toEqual(range(1, 31));
        });

        it('should take the min and the max of the picker together with the range', () => {
            create(c => {
                c.selectMode.set('rangeTo');
                c.values.set([new Date(2026, MAR, 10), null]);
                c.max.set(new Date(2026, MAR, 12));
                c.min.set(new Date(2026, MAR, 5));
            });

            expect(enabledDays()).toEqual(range(5, 12));
        });

        it('should have no bounds without maxRange and in the single mode', () => {
            create(c => {
                c.selectMode.set('rangeTo');
                c.values.set([new Date(2026, MAR, 10), null]);
                c.maxRange.set(null);
            });
            expect(enabledDays()).toEqual(range(1, 31));

            component.maxRange.set({ days: 3 });
            component.selectMode.set('single');
            fixture.detectChanges();
            expect(enabledDays()).toEqual(range(1, 31));
        });

        it('should keep the time of the last day in the range of three and a half days', () => {
            create(c => {
                c.pickerType.set('dateTime');
                c.selectMode.set('rangeTo');
                c.maxRange.set({ days: 3, hours: 12 });
                c.values.set([new Date(2026, MAR, 10, 10, 0), null]);
                c.startAt.set(new Date(2026, MAR, 10, 23, 30));
            });

            // March 13 is the last day: its time 23:30 is after the end of the range, 22:00
            expect(enabledDays()).toEqual(range(1, 13));
            clickDay(13);
            expect(component.values()[1]).toEqual(new Date(2026, MAR, 13, 22, 0));

            // The timer does not go past it
            const container: NgxDateTimeContainer<Date> = fixture.debugElement.query(
                By.directive(NgxDateTimeContainer),
            ).componentInstance;
            (container as unknown as { timeSelected(time: unknown): void }).timeSelected(
                fields(2026, MAR, 13, 23, 0),
            );
            fixture.detectChanges();
            expect(component.values()[1]).toEqual(new Date(2026, MAR, 13, 22, 0));
        });
    });

    describe('of the input', () => {
        function create<C>(component: new () => C): ComponentFixture<C> {
            TestBed.configureTestingModule({
                imports: [component],
                providers: [provideNgxNativeDateAdapter()],
            });
            const fixture = TestBed.createComponent(component);
            fixture.detectChanges();
            return fixture;
        }

        function type(fixture: ComponentFixture<unknown>, index: number, text: string): void {
            const element: HTMLInputElement =
                fixture.nativeElement.querySelectorAll('input')[index];
            element.value = text;
            dispatchFakeEvent(element, 'input');
            fixture.detectChanges();
        }

        it('should give the error to a range of one control that is too long', () => {
            const fixture = create(RangeOfOneControl);
            const control = fixture.componentInstance.control;

            // 7 days with the one of the 'from'
            type(fixture, 0, '3/1/2026 - 3/7/2026');
            expect(control.errors).toBeNull();

            type(fixture, 0, '3/1/2026 - 3/8/2026');
            expect(control.errors).toEqual({
                ngxDateTimeMaxRange: {
                    maxRange: { days: 7 },
                    actual: [new Date(2026, MAR, 1), new Date(2026, MAR, 8)],
                },
            });

            fixture.componentInstance.maxRange.set({ days: 8 });
            fixture.detectChanges();
            expect(control.errors).toBeNull();
        });

        it('should give the error to both controls of ngxDateTimeRange', () => {
            const fixture = create(RangeOfTwoControls);
            const { start, end } = fixture.componentInstance.form.controls;

            // January 31 and a month is February 28: the month ends on the day before it
            type(fixture, 0, '1/31/2026');
            type(fixture, 1, '2/27/2026');
            expect(start.errors).toBeNull();
            expect(end.errors).toBeNull();

            type(fixture, 1, '2/28/2026');
            expect(start.hasError('ngxDateTimeMaxRange')).toBe(true);
            expect(end.hasError('ngxDateTimeMaxRange')).toBe(true);

            type(fixture, 0, '2/1/2026');
            expect(start.errors).toBeNull();
            expect(end.errors).toBeNull();
        });

        it('should measure a range of dates in days, whatever the time of the values', () => {
            const fixture = create(RangeOfTwoControls);
            const { start, end } = fixture.componentInstance.form.controls;

            start.setValue(new Date(2026, MAR, 1, 8, 0));
            end.setValue(new Date(2026, MAR, 31, 20, 0));
            fixture.detectChanges();

            expect(start.errors).toBeNull();
            expect(end.errors).toBeNull();
        });
    });
});

@Component({
    template: `
        <ngx-date-time-inline
            [pickerType]="pickerType()"
            [selectMode]="selectMode()"
            [values]="values()"
            [startAt]="startAt()"
            [min]="min()"
            [max]="max()"
            [maxRange]="maxRange()"
            (valuesChange)="values.set($event)"
        />
    `,
    imports: [NgxDateTimeInline],
})
class InlineRange {
    readonly pickerType = signal<NgxPickerType>('date');
    readonly selectMode = signal<NgxSelectMode>('range');
    readonly values = signal<(Date | null)[]>([]);
    readonly startAt = signal<Date | null>(new Date(2026, MAR, 10));
    readonly min = signal<Date | null>(null);
    readonly max = signal<Date | null>(null);
    readonly maxRange = signal<NgxDateTimeDuration | null>({ days: 3 });
}

@Component({
    template: `
        <input
            [formControl]="control"
            [ngxDateTime]="picker"
            selectMode="range"
            [maxRange]="maxRange()"
        />
        <ngx-date-time #picker pickerType="date" />
    `,
    imports: [ReactiveFormsModule, NGX_DATE_TIME_IMPORTS],
})
class RangeOfOneControl {
    readonly control = new FormControl<(Date | null)[]>([], { nonNullable: true });
    readonly maxRange = signal<NgxDateTimeDuration | null>({ days: 7 });
}

@Component({
    template: `
        <div ngxDateTimeRange [maxRange]="{ months: 1 }" [formGroup]="form">
            <input formControlName="start" [ngxDateTime]="from" selectMode="rangeFrom" />
            <ngx-date-time #from pickerType="date" />
            <input formControlName="end" [ngxDateTime]="to" selectMode="rangeTo" />
            <ngx-date-time #to pickerType="date" />
        </div>
    `,
    imports: [ReactiveFormsModule, NGX_DATE_TIME_IMPORTS, NgxDateTimeRange],
})
class RangeOfTwoControls {
    readonly form = new FormGroup({
        start: new FormControl<Date | null>(null),
        end: new FormControl<Date | null>(null),
    });
}
