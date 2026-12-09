import { Component, Provider, signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { provideOwlNativeDateTime } from './adapter/provide-native-date-time';
import { OWL_DATE_TIME_LOCALE } from './adapter/date-time-adapter';
import { OWL_DATE_TIME_FORMATS } from './adapter/date-time-format';
import { OWL_NATIVE_DATE_TIME_FORMATS } from './adapter/native-date-time-format';
import { provideOwlDateTime } from './options';
import { PickerType } from './date-time-base';
import { dispatchFakeEvent, OWL_DATE_TIME_IMPORTS } from '../../test-helpers';
import { OwlDateTimeInputEvent } from './date-time-input';

describe('OwlDateTimeInput', () => {
    const RU: Provider = { provide: OWL_DATE_TIME_LOCALE, useValue: 'ru-RU' };
    const NL: Provider = { provide: OWL_DATE_TIME_LOCALE, useValue: 'nl-NL' };

    function createComponent<C>(
        component: Type<C>,
        providers: Provider[] = [],
        setup?: (instance: C) => void
    ): ComponentFixture<C> {
        TestBed.configureTestingModule({
            imports: [component],
            providers: [provideOwlNativeDateTime(), ...providers]
        });

        const fixture = TestBed.createComponent(component);
        setup?.(fixture.componentInstance);
        fixture.detectChanges();
        return fixture;
    }

    function getInput(fixture: ComponentFixture<unknown>): HTMLInputElement {
        return fixture.nativeElement.querySelector('input');
    }

    function typeText(fixture: ComponentFixture<unknown>, text: string): void {
        const input = getInput(fixture);
        input.value = text;
        dispatchFakeEvent(input, 'input');
        fixture.detectChanges();
    }

    describe('without strictFormat', () => {
        it('should accept any text that the adapter parses', () => {
            const fixture = createComponent(SingleInput, [], c => c.strict.set(false));
            const control = fixture.componentInstance.control;

            typeText(fixture, 'Jan 16 2024');

            expect(control.value).toEqual(new Date(2024, 0, 16));
            expect(control.valid).toBe(true);
        });

        it('should have no default min and max', () => {
            const fixture = createComponent(SingleInput, [], c => c.strict.set(false));
            const control = fixture.componentInstance.control;

            control.setValue(new Date(999, 0, 1));

            expect(control.valid).toBe(true);
        });
    });

    describe('valueChanges', () => {
        it('should emit once for each typed text', () => {
            const fixture = createComponent(SingleInput);
            const control = fixture.componentInstance.control;
            const values: (Date | null)[] = [];
            control.valueChanges.subscribe(value => values.push(value));

            typeText(fixture, '2/13/2026');
            typeText(fixture, '2/13/20');
            typeText(fixture, '2/13/202x');

            expect(values).toEqual([new Date(2026, 1, 13), null, null]);
        });

        it('should emit once for each typed text in range mode', () => {
            const fixture = createComponent(RangeInput);
            const control = fixture.componentInstance.control;
            const values: (Date | null)[][] = [];
            control.valueChanges.subscribe(value => values.push(value ?? []));

            typeText(fixture, '2/1/2026 - 2/13/2026');
            typeText(fixture, '2/1/2026 - 2/13/20');

            expect(values).toEqual([
                [new Date(2026, 1, 1), new Date(2026, 1, 13)],
                [new Date(2026, 1, 1), null]
            ]);
        });
    });

    describe('strictFormat', () => {
        it('should parse the text in the format of the locale', () => {
            const fixture = createComponent(SingleInput);
            const control = fixture.componentInstance.control;

            typeText(fixture, '2/13/2026');

            expect(control.value).toEqual(new Date(2026, 1, 13));
            expect(control.valid).toBe(true);
        });

        it('should read the day first for a day-first locale', () => {
            const fixture = createComponent(SingleInput, [RU]);
            const control = fixture.componentInstance.control;

            typeText(fixture, '01.02.2026');
            expect(control.value).toEqual(new Date(2026, 1, 1));

            typeText(fixture, '13.02.2026');
            expect(control.value).toEqual(new Date(2026, 1, 13));
            expect(control.valid).toBe(true);
        });

        it('should pass null and set owlDateTimeParse for the text in another format', () => {
            const fixture = createComponent(SingleInput);
            const control = fixture.componentInstance.control;

            for (const text of ['Jan 16 2024', '2026-02-13', '2/13/2026, 1:05 PM']) {
                fixture.componentInstance.inputs.set([]);
                typeText(fixture, text);

                expect(control.value, text).toBeNull();
                expect(control.errors, text).toEqual({ owlDateTimeParse: { text } });
                expect(fixture.componentInstance.inputs(), text).toEqual([null]);
            }
        });

        it('should pass null and set owlDateTimeParse unless the year has 4 digits', () => {
            const fixture = createComponent(SingleInput);
            const control = fixture.componentInstance.control;

            for (const text of ['1/1/2', '1/1/20', '1/1/202', '1/1/12026']) {
                typeText(fixture, text);

                expect(control.value, text).toBeNull();
                expect(control.hasError('owlDateTimeParse'), text).toBe(true);
            }

            typeText(fixture, '1/1/2026');
            expect(control.value).toEqual(new Date(2026, 0, 1));
            expect(control.valid).toBe(true);
        });

        it('should pass null and set owlDateTimeParse for a year before 1000', () => {
            const fixture = createComponent(SingleInput);
            const control = fixture.componentInstance.control;

            for (const text of ['1/1/0999', '12/31/0999', '1/1/0000']) {
                typeText(fixture, text);

                expect(control.value, text).toBeNull();
                expect(control.errors, text).toEqual({ owlDateTimeParse: { text } });
            }

            fixture.componentInstance.yearOnly.set(true);
            fixture.detectChanges();
            typeText(fixture, '1/0999');
            expect(control.value).toBeNull();
            expect(control.hasError('owlDateTimeParse')).toBe(true);

            fixture.componentInstance.yearOnly.set(false);
            fixture.componentInstance.multiyearOnly.set(true);
            fixture.detectChanges();
            typeText(fixture, '0999');
            expect(control.value).toBeNull();
            expect(control.hasError('owlDateTimeParse')).toBe(true);

            typeText(fixture, '1000');
            expect(control.value).toEqual(new Date(1000, 0, 1));
            expect(control.valid).toBe(true);
        });

        it('should show and parse the time in the clock of hour12Timer, null takes the one of the locale', () => {
            const fixture = createComponent(SingleInput, [], c => c.pickerType.set('both'));
            const { control, hour12Timer } = fixture.componentInstance;
            const input = getInput(fixture);

            control.setValue(new Date(2026, 1, 13, 13, 5));
            fixture.detectChanges();
            expect(input.value).toBe('2/13/2026, 1:05 PM');

            hour12Timer.set(false);
            fixture.detectChanges();
            expect(input.value).toBe('2/13/2026, 13:05');

            typeText(fixture, '2/13/2026, 14:10');
            expect(control.value).toEqual(new Date(2026, 1, 13, 14, 10));
            typeText(fixture, '2/13/2026, 2:10 PM');
            expect(control.hasError('owlDateTimeParse')).toBe(true);
        });

        it('should show the time of a day-first locale in the 12-hour clock with hour12Timer', () => {
            const fixture = createComponent(SingleInput, [RU], c => {
                c.pickerType.set('timer');
                c.hour12Timer.set(true);
            });
            const { control } = fixture.componentInstance;

            typeText(fixture, '1:05 PM');

            expect(control.value!.getHours()).toBe(13);
            expect(control.valid).toBe(true);
        });

        it('should pass null and set owlDateTimeParse for a date that does not exist', () => {
            const fixture = createComponent(SingleInput);
            const control = fixture.componentInstance.control;

            typeText(fixture, '2/31/2026');

            expect(control.value).toBeNull();
            expect(control.hasError('owlDateTimeParse')).toBe(true);
        });

        it('should have no error for an empty text', () => {
            const fixture = createComponent(SingleInput);
            const control = fixture.componentInstance.control;

            typeText(fixture, '2/13/20');
            typeText(fixture, ' ');

            expect(control.value).toBeNull();
            expect(control.valid).toBe(true);
        });

        it('should parse the date and the time', () => {
            const fixture = createComponent(SingleInput, [], c => c.pickerType.set('both'));
            const control = fixture.componentInstance.control;

            typeText(fixture, '2/13/2026, 1:05 PM');

            expect(control.value).toEqual(new Date(2026, 1, 13, 13, 5));
            expect(control.valid).toBe(true);
        });

        it('should keep the date of the value when the time is typed', () => {
            const fixture = createComponent(SingleInput, [], c => c.pickerType.set('timer'));
            const control = fixture.componentInstance.control;
            control.setValue(new Date(2020, 4, 17, 8, 30));

            typeText(fixture, '1:05 PM');

            expect(control.value).toEqual(new Date(2020, 4, 17, 13, 5));
            expect(control.valid).toBe(true);
        });

        it('should show and parse the month of a picker with yearOnly', () => {
            const fixture = createComponent(SingleInput, [], c => c.yearOnly.set(true));
            const control = fixture.componentInstance.control;
            control.setValue(new Date(2026, 8, 15));
            fixture.detectChanges();
            expect(getInput(fixture).value).toBe('9/2026');

            typeText(fixture, '11/2026');
            expect(control.value).toEqual(new Date(2026, 10, 1));

            typeText(fixture, '11/3/2026');
            expect(control.hasError('owlDateTimeParse')).toBe(true);
        });

        it('should show and parse the year of a picker with multiyearOnly', () => {
            const fixture = createComponent(SingleInput, [], c => c.multiyearOnly.set(true));
            const control = fixture.componentInstance.control;
            control.setValue(new Date(2026, 8, 15));
            fixture.detectChanges();
            expect(getInput(fixture).value).toBe('2026');

            typeText(fixture, '2027');
            expect(control.value).toEqual(new Date(2027, 0, 1));
        });

        it('should take the date format for a month or a year when the formats have none', () => {
            const fixture = createComponent(SingleInput, [{
                provide: OWL_DATE_TIME_FORMATS,
                useValue: { ...OWL_NATIVE_DATE_TIME_FORMATS, monthPickerInput: undefined, yearPickerInput: undefined }
            }], c => c.yearOnly.set(true));
            fixture.componentInstance.control.setValue(new Date(2026, 8, 15));
            fixture.detectChanges();

            expect(getInput(fixture).value).toBe('9/15/2026');
        });

        it('should parse back the text that the picker shows', () => {
            for (const providers of [[], [RU]]) {
                const fixture = createComponent(SingleInput, providers, c => c.pickerType.set('both'));
                const control = fixture.componentInstance.control;
                const value = new Date(2026, 1, 13, 13, 5);
                control.setValue(value);
                const text = getInput(fixture).value;
                control.setValue(null);

                typeText(fixture, text);

                expect(control.value, text).toEqual(value);
                expect(control.valid, text).toBe(true);
                TestBed.resetTestingModule();
            }
        });

        it('should parse each end in range mode', () => {
            const fixture = createComponent(RangeInput);
            const control = fixture.componentInstance.control;

            typeText(fixture, '2/1/2026 - 2/13/2026');
            expect(control.value).toEqual([new Date(2026, 1, 1), new Date(2026, 1, 13)]);
            expect(control.valid).toBe(true);

            typeText(fixture, '2/1/2026 - 2/13/20');
            expect(control.value).toEqual([new Date(2026, 1, 1), null]);
            expect(control.hasError('owlDateTimeParse')).toBe(true);
        });

        it('should set owlDateTimeParse in range mode when the values stay the same', () => {
            const fixture = createComponent(RangeInput);
            const control = fixture.componentInstance.control;

            typeText(fixture, '2/1/2026 -');
            expect(control.value).toEqual([new Date(2026, 1, 1), null]);
            expect(control.valid).toBe(true);

            typeText(fixture, '2/1/2026 - x');
            expect(control.value).toEqual([new Date(2026, 1, 1), null]);
            expect(control.hasError('owlDateTimeParse')).toBe(true);

            typeText(fixture, '2/1/2026 -');
            expect(control.valid).toBe(true);
        });

        it('should split the range without spaces around the separator', () => {
            const fixture = createComponent(RangeInput);
            const control = fixture.componentInstance.control;

            typeText(fixture, '2/1/2026-2/13/2026');

            expect(control.value).toEqual([new Date(2026, 1, 1), new Date(2026, 1, 13)]);
            expect(control.valid).toBe(true);
        });

        it('should split the range of the dates that have the separator inside', () => {
            const fixture = createComponent(RangeInput, [NL]);
            const control = fixture.componentInstance.control;
            const from = new Date(2026, 1, 13);
            const to = new Date(2026, 1, 14);

            typeText(fixture, '13-2-2026 - 14-2-2026');
            expect(control.value).toEqual([from, to]);
            expect(control.valid).toBe(true);

            for (const text of ['13-2-2026', '13-2-2026 -']) {
                typeText(fixture, text);
                expect(control.value, text).toEqual([from, null]);
                expect(control.valid, text).toBe(true);
            }

            typeText(fixture, '13-2-2026-14-2-2026');
            expect(control.value).toEqual([from, to]);
            expect(control.valid).toBe(true);
        });

        it('should parse back the range that the input shows', () => {
            const fixture = createComponent(RangeInput, [NL]);
            const control = fixture.componentInstance.control;
            const value = [new Date(2026, 1, 13), new Date(2026, 1, 14)];
            control.setValue(value);
            const text = getInput(fixture).value;
            control.setValue(null);

            typeText(fixture, text);

            expect(control.value, text).toEqual(value);
            expect(control.valid, text).toBe(true);
        });

        it('should limit the value to 4-digit years by default', () => {
            const fixture = createComponent(SingleInput);
            const control = fixture.componentInstance.control;

            control.setValue(new Date(999, 11, 31));
            expect(control.hasError('owlDateTimeMin')).toBe(true);

            control.setValue(new Date(1000, 0, 1));
            expect(control.valid).toBe(true);

            control.setValue(new Date(9999, 11, 31, 23, 59, 59));
            expect(control.valid).toBe(true);

            control.setValue(new Date(10000, 0, 1));
            expect(control.hasError('owlDateTimeMax')).toBe(true);
        });

        it('should let min override the default one', () => {
            const fixture = createComponent(SingleInput, [], c => c.min.set(new Date(500, 0, 1)));
            const control = fixture.componentInstance.control;

            control.setValue(new Date(999, 11, 31));

            expect(control.valid).toBe(true);
        });

        it('should take the default from the global option', () => {
            const fixture = createComponent(GlobalOptionInput, [
                provideOwlDateTime({ strictFormat: true })
            ]);
            const control = fixture.componentInstance.control;

            typeText(fixture, 'Jan 16 2024');

            expect(control.value).toBeNull();
            expect(control.hasError('owlDateTimeParse')).toBe(true);
        });
    });
});

@Component({
    template: `
        <input [formControl]="control" [owlDateTime]="d" [strictFormat]="strict()" [min]="min()"
               (dateTimeInput)="addInput($event.value)">
        <owl-date-time [pickerType]="pickerType()" [yearOnly]="yearOnly()" [multiyearOnly]="multiyearOnly()"
                       [hour12Timer]="hour12Timer()" #d />
    `,
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS]
})
class SingleInput {
    readonly control = new FormControl<Date | null>(null);
    readonly strict = signal(true);
    readonly pickerType = signal<PickerType>('calendar');
    readonly yearOnly = signal(false);
    readonly multiyearOnly = signal(false);
    readonly hour12Timer = signal<boolean | null>(null);
    readonly min = signal<Date | null>(null);
    /** The values of the dateTimeInput events */
    readonly inputs = signal<OwlDateTimeInputEvent<Date>['value'][]>([]);

    addInput(value: OwlDateTimeInputEvent<Date>['value']): void {
        this.inputs.update(inputs => [...inputs, value]);
    }
}

@Component({
    template: `
        <input [formControl]="control" [owlDateTime]="d" selectMode="range" [strictFormat]="true">
        <owl-date-time [pickerType]="'calendar'" #d />
    `,
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS]
})
class RangeInput {
    readonly control = new FormControl<(Date | null)[] | null>(null);
}

@Component({
    template: `
        <input [formControl]="control" [owlDateTime]="d">
        <owl-date-time [pickerType]="'calendar'" #d />
    `,
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS]
})
class GlobalOptionInput {
    readonly control = new FormControl<Date | null>(null);
}
