import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { dispatchMouseEvent } from '../../test-helpers';
import { provideOwlNativeDateTime } from './adapter/provide-native-date-time';
import { OwlDateTimeContainer } from './date-time-container';
import { OwlDateTimeInline } from './date-time-inline';
import { SelectMode } from './date-time-base';

describe('OwlDateTimeInline', () => {
    function createComponent(): ComponentFixture<InlineWithValue> {
        TestBed.configureTestingModule({ imports: [InlineWithValue], providers: [provideOwlNativeDateTime()] });
        const fixture = TestBed.createComponent(InlineWithValue);
        fixture.detectChanges();
        return fixture;
    }

    function getPickerMoment(fixture: ComponentFixture<unknown>): Date | null {
        const container: OwlDateTimeContainer<Date> = fixture.debugElement.query(
            By.directive(OwlDateTimeContainer)
        ).componentInstance;
        return container.pickerMoment();
    }

    it('should show the date of the startAt input, otherwise of the value', () => {
        const fixture = createComponent();
        expect(getPickerMoment(fixture)).toEqual(new Date(2020, 0, 15));

        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ imports: [InlineWithValue], providers: [provideOwlNativeDateTime()] });
        const withStartAt = TestBed.createComponent(InlineWithValue);
        withStartAt.componentInstance.startAt.set(new Date(2019, 5, 1));
        withStartAt.detectChanges();
        expect(getPickerMoment(withStartAt)).toEqual(new Date(2019, 5, 1));
    });

    describe('disabled', () => {
        function createDisabled(): ComponentFixture<InlineWithValue> {
            TestBed.configureTestingModule({ imports: [InlineWithValue], providers: [provideOwlNativeDateTime()] });
            const fixture = TestBed.createComponent(InlineWithValue);
            fixture.componentInstance.disabled.set(true);
            fixture.detectChanges();
            return fixture;
        }

        it('should disable its buttons, timer inputs and days', () => {
            const fixture = createDisabled();
            const element: HTMLElement = fixture.nativeElement;
            const controls = () => [...element.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input')];
            const cells = () => [...element.querySelectorAll('.owl-dt-calendar-cell')];

            expect(controls().length).toBeGreaterThan(0);
            expect(controls().every(control => control.disabled)).toBe(true);
            // No day takes the focus, and the screen readers hear that they are disabled
            expect(cells().some(cell => cell.getAttribute('tabindex') === '0')).toBe(false);
            expect(cells().every(cell => cell.getAttribute('aria-disabled') === 'true')).toBe(true);
            expect(element.querySelector('[inert]')).toBeNull();

            fixture.componentInstance.disabled.set(false);
            fixture.detectChanges();
            expect(controls().some(control => control.disabled)).toBe(false);
            expect(cells().filter(cell => cell.getAttribute('tabindex') === '0')).toHaveLength(1);
        });

        it("should disable the 'from' and 'to' of a range", () => {
            const fixture = createDisabled();
            fixture.componentInstance.selectMode.set('range');
            fixture.detectChanges();
            const ranges = [...fixture.nativeElement.querySelectorAll('.owl-dt-container-range')];

            expect(ranges).toHaveLength(2);
            expect(ranges.every(range => range.getAttribute('tabindex') === '-1')).toBe(true);
            expect(ranges.every(range => range.getAttribute('aria-disabled') === 'true')).toBe(true);

            dispatchMouseEvent(ranges[1], 'click');
            fixture.detectChanges();
            expect(ranges[1].getAttribute('aria-checked')).toBe('false');
        });

        it('should not select a day, move the calendar or change the time', () => {
            const fixture = createDisabled();
            const inline: OwlDateTimeInline<Date> = fixture.debugElement.query(By.directive(OwlDateTimeInline)).componentInstance;
            const dates: Date[] = [];
            inline.dateSelected.subscribe(date => dates.push(date));

            dispatchMouseEvent(fixture.nativeElement.querySelector('.owl-dt-calendar-cell[aria-label="January 20, 2020"]'), 'click');
            fixture.detectChanges();
            dispatchMouseEvent(fixture.nativeElement.querySelector('.owl-dt-timer-box .owl-dt-control-arrow-button'), 'click');
            fixture.detectChanges();

            expect(inline.selected()).toEqual(new Date(2020, 0, 15));
            expect(getPickerMoment(fixture)).toEqual(new Date(2020, 0, 15));
            expect(dates).toEqual([]);
        });
    });

    it('should go to a new value of the value input', () => {
        const fixture = createComponent();

        fixture.componentInstance.value.set(new Date(2021, 5, 20));
        fixture.detectChanges();

        expect(getPickerMoment(fixture)).toEqual(new Date(2021, 5, 20));
    });
});

@Component({
    template: `
        <owl-date-time-inline [value]="value()" [startAt]="startAt()" [disabled]="disabled()" [selectMode]="selectMode()" />
    `,
    imports: [OwlDateTimeInline]
})
class InlineWithValue {
    readonly value = signal<Date | null>(new Date(2020, 0, 15));
    readonly startAt = signal<Date | null>(null);
    readonly disabled = signal(false);
    readonly selectMode = signal<SelectMode>('single');
}
