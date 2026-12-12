import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { dispatchFakeEvent, fields, JAN, NGX_DATE_TIME_IMPORTS } from '../../test-helpers';
import { NgxDateTimeFields } from '../utils/date-fields';
import { provideNgxNativeDateAdapter } from './adapters/native-date/provide-native-date-adapter';
import { NgxSelectMode } from './date-time-base';
import { NgxDateTimeIntl } from './date-time-intl';

describe('the hints of the calendar', () => {
    let fixture: ComponentFixture<MonthViewWithHints>;
    let component: MonthViewWithHints;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [MonthViewWithHints],
            providers: [provideNgxNativeDateAdapter()],
        });
        fixture = TestBed.createComponent(MonthViewWithHints);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    /** The cell of the day of January 2018 */
    function cell(day: number): HTMLElement {
        const element: HTMLElement = fixture.nativeElement;
        return [...element.querySelectorAll<HTMLElement>('.ngx-dt-calendar-cell')].find(
            td =>
                !td.querySelector('.ngx-dt-calendar-cell-out') &&
                td.querySelector('.ngx-dt-calendar-cell-content')!.textContent.trim() ===
                    String(day),
        )!;
    }

    function point(day: number): void {
        dispatchFakeEvent(cell(day), 'mouseenter');
        fixture.detectChanges();
    }

    function leave(day: number): void {
        dispatchFakeEvent(cell(day), 'mouseleave');
        fixture.detectChanges();
    }

    /** The hint: in the overlay container, out of the calendar */
    function tooltip(): HTMLElement | null {
        return document.querySelector('.cdk-overlay-container .ngx-dt-calendar-cell-tooltip');
    }

    /** The text of the hint, its no-break spaces as spaces */
    function tooltipText(): string {
        return tooltip()!
            .textContent.trim()
            .replace(/\u00a0/g, ' ');
    }

    /** The days with the class, in the month */
    function daysWith(className: string): number[] {
        return Array.from({ length: 31 }, (_, index) => index + 1).filter(day =>
            cell(day).classList.contains(className),
        );
    }

    describe('of a day that cannot be selected', () => {
        it('should tell the min and the max on the pointed day', () => {
            point(5);
            expect(tooltipText()).toBe('Not before January 10, 2018');
            // The date is not broken across lines, the label is
            expect(tooltip()!.textContent.trim()).toBe('Not before January\u00a010,\u00a02018');
            expect(cell(5).getAttribute('aria-describedby')).toBe(tooltip()!.id);
            expect(tooltip()!.getAttribute('role')).toBe('tooltip');

            leave(5);
            expect(tooltip()).toBeNull();
            expect(cell(5).hasAttribute('aria-describedby')).toBe(false);

            point(25);
            expect(tooltipText()).toBe('Not after January 20, 2018');
        });

        it('should tell the longest range when maxRange gives the bound', () => {
            component.rangeMaxDate.set(fields(2018, JAN, 20));
            fixture.detectChanges();
            point(25);
            expect(tooltipText()).toBe('The longest range ends on January 20, 2018');

            component.rangeMinDate.set(fields(2018, JAN, 10));
            fixture.detectChanges();
            point(5);
            expect(tooltipText()).toBe('The longest range starts on January 10, 2018');
        });

        it('should show no hint on a day that can be selected or that the filter rejects', () => {
            point(15);
            expect(tooltip()).toBeNull();

            component.dateFilter.set(date => date.date !== 16);
            fixture.detectChanges();
            point(16);
            expect(cell(16).classList).toContain('ngx-dt-calendar-cell-disabled');
            expect(tooltip()).toBeNull();
        });

        it('should show the hint of the focused day and follow the labels', () => {
            dispatchFakeEvent(cell(25), 'focus');
            fixture.detectChanges();
            expect(tooltipText()).toBe('Not after January 20, 2018');

            TestBed.inject(NgxDateTimeIntl).labels.update(labels => ({
                ...labels,
                maxDateLabel: 'Pas après le {date}',
            }));
            fixture.detectChanges();
            expect(tooltipText()).toBe('Pas après le January 20, 2018');

            dispatchFakeEvent(cell(25), 'blur');
            fixture.detectChanges();
            expect(tooltip()).toBeNull();
        });

        it('should show the hint in an overlay at the pointed day, taking no pointer', () => {
            point(25);
            const pane = tooltip()!.closest<HTMLElement>('.cdk-overlay-pane')!;
            expect(pane.classList).toContain('ngx-dt-calendar-tooltip-pane');
            expect(fixture.nativeElement.contains(tooltip())).toBe(false);

            // Another day with the same reason moves the same hint
            point(27);
            expect(document.querySelectorAll('.ngx-dt-calendar-cell-tooltip')).toHaveLength(1);
            expect(cell(27).getAttribute('aria-describedby')).toBe(tooltip()!.id);
            expect(cell(25).hasAttribute('aria-describedby')).toBe(false);

            fixture.destroy();
            expect(tooltip()).toBeNull();
        });
    });

    describe('of the range under the pointer', () => {
        it("should show the 'to' after the 'from' in the range mode", () => {
            component.selectMode.set('range');
            component.selecteds.set([fields(2018, JAN, 12), null]);
            fixture.detectChanges();

            point(15);
            expect(daysWith('ngx-dt-calendar-cell-in-preview')).toEqual([12, 13, 14, 15]);
            expect(daysWith('ngx-dt-calendar-cell-preview-start')).toEqual([12]);
            expect(daysWith('ngx-dt-calendar-cell-preview-end')).toEqual([15]);
            expect(daysWith('ngx-dt-calendar-cell-pointed')).toEqual([15]);

            // Before the 'from' a new range starts: there is no preview
            point(11);
            expect(daysWith('ngx-dt-calendar-cell-in-preview')).toEqual([]);

            leave(11);
            point(13);
            leave(13);
            expect(daysWith('ngx-dt-calendar-cell-in-preview')).toEqual([]);
        });

        it('should show no preview in the range mode with both ends, it starts a new range', () => {
            component.selectMode.set('range');
            component.selecteds.set([fields(2018, JAN, 12), fields(2018, JAN, 14)]);
            fixture.detectChanges();

            point(17);
            expect(daysWith('ngx-dt-calendar-cell-in-preview')).toEqual([]);
        });

        it('should show the other end of the rangeFrom and the rangeTo modes', () => {
            component.selectMode.set('rangeFrom');
            component.selecteds.set([fields(2018, JAN, 12), fields(2018, JAN, 18)]);
            fixture.detectChanges();
            point(15);
            expect(daysWith('ngx-dt-calendar-cell-in-preview')).toEqual([15, 16, 17, 18]);

            component.selectMode.set('rangeTo');
            fixture.detectChanges();
            point(19);
            expect(daysWith('ngx-dt-calendar-cell-in-preview')).toEqual([
                12, 13, 14, 15, 16, 17, 18, 19,
            ]);
        });

        it('should show no preview on a day that cannot be selected, nor in the single mode', () => {
            component.selectMode.set('rangeTo');
            component.selecteds.set([fields(2018, JAN, 12), null]);
            fixture.detectChanges();
            point(25);
            expect(daysWith('ngx-dt-calendar-cell-in-preview')).toEqual([]);

            component.selectMode.set('single');
            fixture.detectChanges();
            point(15);
            expect(daysWith('ngx-dt-calendar-cell-in-preview')).toEqual([]);
        });
    });
});

@Component({
    template: `
        <ngx-date-time-month-view
            [pickerMoment]="pickerMoment"
            [selectMode]="selectMode()"
            [selecteds]="selecteds()"
            [minDate]="minDate"
            [maxDate]="maxDate"
            [rangeMinDate]="rangeMinDate()"
            [rangeMaxDate]="rangeMaxDate()"
            [dateFilter]="dateFilter()"
            [firstDayOfWeek]="0"
        />
    `,
    imports: [NGX_DATE_TIME_IMPORTS],
})
class MonthViewWithHints {
    readonly pickerMoment = fields(2018, JAN, 15);
    readonly selectMode = signal<NgxSelectMode>('single');
    readonly selecteds = signal<(NgxDateTimeFields | null)[]>([]);
    readonly minDate = fields(2018, JAN, 10);
    readonly maxDate = fields(2018, JAN, 20);
    readonly rangeMinDate = signal<NgxDateTimeFields | null>(null);
    readonly rangeMaxDate = signal<NgxDateTimeFields | null>(null);
    readonly dateFilter = signal<((date: NgxDateTimeFields) => boolean) | null>(null);
}
