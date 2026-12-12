import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { dispatchFakeEvent, NGX_DATE_TIME_IMPORTS } from '../../test-helpers';
import { provideNgxNativeDateAdapter } from './adapters/native-date/provide-native-date-adapter';
import { NgxDateTime } from './date-time';
import { NgxDateTimeInput } from './date-time-input';
import { NgxDateTimeRange } from './date-time-range';

describe('NgxDateTimeRange', () => {
    const jan9 = new Date(2026, 0, 9);
    const jan18 = new Date(2026, 0, 18);
    const feb2 = new Date(2026, 1, 2);

    let fixture: ComponentFixture<RangeOfTwoControls>;
    let form: RangeOfTwoControls['form'];
    let fromElement: HTMLInputElement;
    let toElement: HTMLInputElement;
    let fromInput: NgxDateTimeInput<Date>;
    let toInput: NgxDateTimeInput<Date>;
    let fromPicker: NgxDateTime<Date>;

    const type = (element: HTMLInputElement, text: string) => {
        element.value = text;
        dispatchFakeEvent(element, 'input');
        fixture.detectChanges();
    };
    const times = (values: readonly (Date | null)[]) => values.map(date => date?.getTime() ?? null);

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [RangeOfTwoControls],
            providers: [provideNgxNativeDateAdapter()],
        });
        fixture = TestBed.createComponent(RangeOfTwoControls);
        form = fixture.componentInstance.form;
        form.setValue({ start: jan9, end: jan18 });
        fixture.detectChanges();

        [fromElement, toElement] = fixture.nativeElement.querySelectorAll('input');
        [fromInput, toInput] = fixture.debugElement
            .queryAll(By.directive(NgxDateTimeInput))
            .map(element => element.injector.get(NgxDateTimeInput));
        fromPicker = fixture.debugElement.queryAll(By.directive(NgxDateTime))[0].componentInstance;
    });

    it('should show the date of each control in its input and the range in both', () => {
        expect(fromElement.value).toBe('1/9/2026');
        expect(toElement.value).toBe('1/18/2026');
        expect(times(fromInput.currentValues())).toEqual(times([jan9, jan18]));
        expect(times(toInput.currentValues())).toEqual(times([jan9, jan18]));
    });

    it('should open the picker of an end at the whole range', () => {
        fromPicker.open();
        fixture.detectChanges();

        expect(times(fromPicker.selecteds())).toEqual(times([jan9, jan18]));
        fromPicker.close();
    });

    it('should give the typed date to the control of its end only', () => {
        type(fromElement, '1/12/2026');

        expect(form.getRawValue()).toEqual({ start: new Date(2026, 0, 12), end: jan18 });
        expect(times(toInput.currentValues())).toEqual(times([new Date(2026, 0, 12), jan18]));
    });

    it('should follow a value of the code in the other end', () => {
        form.controls.end.setValue(feb2);
        fixture.detectChanges();

        expect(toElement.value).toBe('2/2/2026');
        expect(fromElement.value).toBe('1/9/2026');
        expect(times(fromInput.currentValues())).toEqual(times([jan9, feb2]));
    });

    it('should give the date selected in the picker of an end to its control', () => {
        fromPicker.selecteds.set([new Date(2026, 0, 3), jan18]);
        fromPicker.confirmSelect();
        fixture.detectChanges();

        expect(form.getRawValue()).toEqual({ start: new Date(2026, 0, 3), end: jan18 });
        expect(fromElement.value).toBe('1/3/2026');
    });

    it('should empty the other end that the picker left out of the range', () => {
        // A 'from' after the 'to': the picker of the 'from' drops the 'to'
        fromPicker.selecteds.set([feb2, null]);
        fromPicker.confirmSelect();
        fixture.detectChanges();

        expect(form.getRawValue()).toEqual({ start: feb2, end: null });
        expect(toElement.value).toBe('');
        expect(form.controls.start.errors).toBeNull();
        expect(form.controls.end.hasError('required')).toBe(true);
        expect(times(toInput.currentValues())).toEqual(times([feb2, null]));
    });

    it('should keep the other end when the typed date puts it out of the range', () => {
        type(fromElement, '2/2/2026');

        expect(form.getRawValue()).toEqual({ start: feb2, end: jan18 });
        expect(form.controls.start.hasError('ngxDateTimeRange')).toBe(true);
    });

    it('should mark both ends while the from is after the to', () => {
        type(toElement, '1/5/2026');

        expect(form.controls.start.hasError('ngxDateTimeRange')).toBe(true);
        expect(form.controls.end.hasError('ngxDateTimeRange')).toBe(true);

        type(fromElement, '1/2/2026');

        expect(form.controls.start.errors).toBeNull();
        expect(form.controls.end.errors).toBeNull();
    });

    it('should validate each end by its own min, required and parse', () => {
        type(fromElement, '1/1/2026');
        expect(form.controls.start.hasError('ngxDateTimeMin')).toBe(true);
        expect(form.controls.end.errors).toBeNull();

        type(toElement, '');
        expect(form.controls.end.hasError('required')).toBe(true);
        expect(form.controls.end.hasError('ngxRequiredDateTimeRange')).toBe(false);

        type(toElement, '1/x/2026');
        expect(form.controls.end.hasError('ngxDateTimeParse')).toBe(true);
        expect(form.controls.start.hasError('ngxDateTimeParse')).toBe(false);
    });
});

@Component({
    template: `
        <div ngxDateTimeRange [formGroup]="form">
            <input
                formControlName="start"
                [ngxDateTime]="from"
                selectMode="rangeFrom"
                [min]="min"
                required
            />
            <ngx-date-time #from pickerType="date" />
            <input formControlName="end" [ngxDateTime]="to" selectMode="rangeTo" required />
            <ngx-date-time #to pickerType="date" />
        </div>
    `,
    imports: [ReactiveFormsModule, NGX_DATE_TIME_IMPORTS, NgxDateTimeRange],
})
class RangeOfTwoControls {
    readonly min = new Date(2026, 0, 2);
    readonly form = new FormGroup({
        start: new FormControl<Date | null>(null),
        end: new FormControl<Date | null>(null),
    });
}
