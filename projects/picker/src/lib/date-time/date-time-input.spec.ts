import { Component, Provider, signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { provideOwlNativeDateTime } from './adapter/provide-native-date-time';
import { provideOwlUnixTimestampDateTime } from './adapter/unix-timestamp-adapter/provide-unix-timestamp-date-time';
import { OWL_DATE_TIME_LOCALE } from './adapter/date-time-adapter';
import { OWL_DATE_TIME_FORMATS } from './adapter/date-time-format';
import { OWL_NATIVE_DATE_TIME_FORMATS } from './adapter/native-date-time-format';
import { provideOwlDateTime } from './options';
import { PickerType } from './date-time-base';
import { dispatchFakeEvent, dispatchKeyboardEvent, dispatchMouseEvent, OWL_DATE_TIME_IMPORTS } from '../../test-helpers';
import { OwlDateTime } from './date-time';
import { OwlDateTimeContainer } from './date-time-container';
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

    describe('popup', () => {
        async function open(fixture: ComponentFixture<unknown>): Promise<OwlDateTimeContainer<Date>> {
            fixture.debugElement.query(By.directive(OwlDateTime)).componentInstance.open();
            fixture.detectChanges();
            await fixture.whenStable();
            return fixture.debugElement.query(By.directive(OwlDateTimeContainer)).componentInstance;
        }

        function clickDay(label: string): void {
            dispatchMouseEvent(document.querySelector(`.owl-dt-calendar-cell[aria-label="${label}"]`), 'click');
        }

        async function clickSet(fixture: ComponentFixture<unknown>): Promise<void> {
            dispatchMouseEvent(document.querySelectorAll('.owl-dt-container-control-button')[1], 'click');
            fixture.detectChanges();
            await fixture.whenStable();
        }

        function pressKey(key: string): void {
            dispatchKeyboardEvent(document.querySelector('.owl-dt-calendar-month-table tbody'), 'keydown', key);
        }

        it('should keep a range in order when both ends are the same day', async () => {
            const fixture = createComponent(RangeInput, [], c => {
                c.pickerType.set('both');
                c.control.setValue([new Date(2026, 0, 1, 18), new Date(2026, 0, 3, 9)]);
            });
            await open(fixture);

            clickDay('January 5, 2026');
            fixture.detectChanges();
            clickDay('January 5, 2026');
            fixture.detectChanges();
            await clickSet(fixture);

            // The 'to' keeps its 09:00 only while it is not before the 'from'
            expect(fixture.componentInstance.control.value).toEqual([new Date(2026, 0, 5, 18), new Date(2026, 0, 5, 18)]);
            expect(fixture.componentInstance.control.valid).toBe(true);
        });

        it('should keep the end of a range before the max', async () => {
            const max = new Date(2026, 0, 10, 12);
            const fixture = createComponent(RangeInput, [], c => {
                c.pickerType.set('both');
                c.max.set(max);
                c.control.setValue([new Date(2026, 0, 1, 8), new Date(2026, 0, 3, 18)]);
            });
            await open(fixture);

            clickDay('January 5, 2026');
            fixture.detectChanges();
            clickDay('January 10, 2026');
            fixture.detectChanges();
            await clickSet(fixture);

            expect(fixture.componentInstance.control.value).toEqual([new Date(2026, 0, 5, 8), max]);
            expect(fixture.componentInstance.control.valid).toBe(true);
        });

        it('should set the date the picker shows when nothing is selected', async () => {
            const min = new Date(2100, 0, 1);
            const fixture = createComponent(SingleInput, [], c => {
                c.pickerType.set('both');
                c.min.set(min);
            });
            await open(fixture);

            await clickSet(fixture);

            expect(fixture.componentInstance.control.value).toEqual(min);
            expect(fixture.componentInstance.control.valid).toBe(true);
        });

        it('should keep the time when the keyboard moves to the day of the max', async () => {
            const fixture = createComponent(SingleInput, [], c => {
                c.pickerType.set('both');
                c.max.set(new Date(2026, 0, 10, 20));
                c.control.setValue(new Date(2026, 0, 9, 15));
            });
            const container = await open(fixture);

            pressKey('ArrowRight');
            fixture.detectChanges();
            expect(container.pickerMoment()).toEqual(new Date(2026, 0, 10, 15));

            // Past the max it stays on its day
            pressKey('ArrowRight');
            fixture.detectChanges();
            expect(container.pickerMoment()).toEqual(new Date(2026, 0, 10, 15));
        });

        it('should keep the time when the keyboard comes back from the day of the min', async () => {
            const fixture = createComponent(SingleInput, [], c => {
                c.pickerType.set('both');
                c.min.set(new Date(2026, 0, 5, 10));
                c.control.setValue(new Date(2026, 0, 5, 10));
            });
            const container = await open(fixture);

            pressKey('ArrowLeft');
            fixture.detectChanges();
            pressKey('ArrowLeft');
            fixture.detectChanges();
            pressKey('ArrowRight');
            fixture.detectChanges();

            expect(container.pickerMoment()).toEqual(new Date(2026, 0, 6, 10));
        });

        it('should give the timer the clock of a format that has its own one', async () => {
            const fixture = createComponent(SingleInput, [{
                provide: OWL_DATE_TIME_FORMATS,
                useValue: {
                    ...OWL_NATIVE_DATE_TIME_FORMATS,
                    fullPickerInput: { ...OWL_NATIVE_DATE_TIME_FORMATS.fullPickerInput, hour12: false }
                }
            }], c => {
                c.pickerType.set('both');
                c.control.setValue(new Date(2026, 0, 9, 15, 5));
            });
            await open(fixture);

            // en-US has the 12-hour clock, the format has the 24-hour one
            expect(getInput(fixture).value).toBe('1/9/2026, 15:05');
            expect(document.querySelector('.owl-dt-timer-hour12')).toBeNull();
            expect(document.querySelector<HTMLInputElement>('.owl-dt-timer-input')!.value).toBe('15');

            // The hour12Timer input is for the timer, the format keeps its clock
            fixture.componentInstance.hour12Timer.set(true);
            fixture.detectChanges();
            expect(document.querySelector('.owl-dt-timer-hour12')).not.toBeNull();
            expect(getInput(fixture).value).toBe('1/9/2026, 15:05');
        });

        it('should take another input after its input is destroyed', () => {
            const fixture = createComponent(ToggledInput);

            fixture.componentInstance.show.set(false);
            fixture.detectChanges();
            fixture.componentInstance.show.set(true);
            fixture.detectChanges();

            const picker: OwlDateTime<Date> = fixture.debugElement.query(By.directive(OwlDateTime)).componentInstance;
            expect(picker.dtInput?.elementRef.nativeElement).toBe(getInput(fixture));
        });

        it('should select the day of a min that has a time', async () => {
            const min = new Date(2026, 1, 10, 10, 30);
            const fixture = createComponent(SingleInput, [], c => {
                c.control.setValue(new Date(2026, 1, 20));
                c.min.set(min);
            });
            await open(fixture);

            clickDay('February 10, 2026');
            fixture.detectChanges();
            await fixture.whenStable();

            expect(fixture.componentInstance.control.value).toEqual(min);
            expect(fixture.componentInstance.control.valid).toBe(true);
        });

        it('should select a month with Enter when the popup closes at once', async () => {
            const fixture = createComponent(SingleInput, [], c => {
                c.control.setValue(new Date(2026, 1, 20));
                c.yearOnly.set(true);
            });
            await open(fixture);

            dispatchKeyboardEvent(document.querySelector('.owl-dt-calendar-year-table tbody'), 'keydown', 'Enter');
            fixture.detectChanges();
            await fixture.whenStable();

            expect(fixture.componentInstance.control.value).toEqual(new Date(2026, 1, 1));
            expect(document.querySelector('owl-date-time-container')).toBeNull();
        });

        it('should select a year with Enter when the popup closes at once', async () => {
            const fixture = createComponent(SingleInput, [], c => {
                c.control.setValue(new Date(2026, 1, 20));
                c.multiyearOnly.set(true);
            });
            await open(fixture);

            dispatchKeyboardEvent(document.querySelector('.owl-dt-calendar-multi-year-table tbody'), 'keydown', 'Enter');
            fixture.detectChanges();
            await fixture.whenStable();

            expect(fixture.componentInstance.control.value).toEqual(new Date(2026, 0, 1));
            expect(document.querySelector('owl-date-time-container')).toBeNull();
        });
    });

    describe('with the Unix timestamp adapter', () => {
        const UNIX = provideOwlUnixTimestampDateTime();

        function openPicker(fixture: ComponentFixture<unknown>): OwlDateTime<number> {
            const picker: OwlDateTime<number> = fixture.debugElement.query(By.directive(OwlDateTime)).componentInstance;
            picker.open();
            fixture.detectChanges();
            return picker;
        }

        it('should show the timestamp 0', () => {
            const fixture = createComponent(UnixInput, UNIX, c => c.control.setValue(0));

            expect(getInput(fixture).value).toBe(new Date(0).toLocaleDateString('en-US'));
        });

        it('should validate by a min or a max of 0', () => {
            const fixture = createComponent(UnixInput, UNIX, c => c.min.set(0));
            const control = fixture.componentInstance.control;

            control.setValue(-60_000);
            expect(control.hasError('owlDateTimeMin')).toBe(true);

            control.setValue(0);
            expect(control.valid).toBe(true);
        });

        it('should set owlDateTimeParse for text that is not a date', () => {
            const fixture = createComponent(UnixInput, UNIX);
            const control = fixture.componentInstance.control;

            typeText(fixture, '1/5/2026');
            expect(control.value).toBe(new Date(2026, 0, 5).getTime());

            typeText(fixture, '1/5/20x6');
            expect(control.value).toBeNull();
            expect(control.hasError('owlDateTimeParse')).toBe(true);
        });

        it('should open at the timestamp 0 and show it selected', async () => {
            const fixture = createComponent(UnixInput, UNIX, c => c.control.setValue(0));
            openPicker(fixture);
            await fixture.whenStable();

            const container: OwlDateTimeContainer<number> = fixture.debugElement.query(
                By.directive(OwlDateTimeContainer)
            ).componentInstance;
            expect(container.pickerMoment()).toBe(0);
            expect(document.querySelector('.owl-dt-calendar-cell-selected')!.textContent!.trim())
                .toBe(String(new Date(0).getDate()));
        });

        it('should take undefined as no value', () => {
            const fixture = createComponent(UnixInput, UNIX, c => c.control.setValue(0));
            const control = fixture.componentInstance.control;

            control.setValue(undefined as unknown as null);

            expect(getInput(fixture).value).toBe('');
            expect(control.valid).toBe(true);
        });

        it('should take a range with an end of 0 and an end that is undefined', async () => {
            const fixture = createComponent(RangeInput, UNIX);
            const control = fixture.componentInstance.control as unknown as FormControl<(number | undefined)[]>;

            control.setValue([0, undefined]);
            fixture.detectChanges();
            expect(getInput(fixture).value).toBe(`${new Date(0).toLocaleDateString('en-US')} - `);
            expect(control.valid).toBe(true);

            // An array of one end only
            control.setValue([0]);
            fixture.detectChanges();
            expect(getInput(fixture).value).toBe(`${new Date(0).toLocaleDateString('en-US')} - `);

            const picker: OwlDateTime<number> = fixture.debugElement.query(By.directive(OwlDateTime)).componentInstance;
            picker.open();
            fixture.detectChanges();
            await fixture.whenStable();
            const container: OwlDateTimeContainer<number> = fixture.debugElement.query(
                By.directive(OwlDateTimeContainer)
            ).componentInstance;
            expect(container.pickerMoment()).toBe(0);
            expect(document.querySelector('.owl-dt-container-from .owl-dt-container-info-value')!.textContent)
                .toBe(new Date(0).toLocaleDateString('en-US'));
            expect(document.querySelector('.owl-dt-container-to .owl-dt-container-info-value')!.textContent).toBe('');
        });

        it('should give the timestamp 0 selected in the picker to the control', async () => {
            const fixture = createComponent(UnixInput, UNIX, c => c.control.setValue(1000));
            const picker = openPicker(fixture);
            await fixture.whenStable();

            picker.select(0);
            fixture.detectChanges();
            await fixture.whenStable();

            expect(fixture.componentInstance.control.value).toBe(0);
        });
    });

    describe('valueChanges', () => {
        it('should not emit when the input is created', () => {
            const values: (Date | null)[] = [];
            const fixture = createComponent(SingleInput, [], c => {
                c.min.set(new Date(2020, 0, 1));
                c.control.valueChanges.subscribe(value => values.push(value));
            });
            fixture.detectChanges();

            expect(values).toEqual([]);
        });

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

            control.setValue(new Date(2026, 1, 13, 14, 10));
            expect(getInput(fixture).value).toMatch(/^2:10\sPM$/);
        });

        it('should show and parse a date of a locale that has another calendar in the Gregorian one', () => {
            const fixture = createComponent(SingleInput, [{ provide: OWL_DATE_TIME_LOCALE, useValue: 'fa' }]);
            const control = fixture.componentInstance.control;

            control.setValue(new Date(2026, 1, 13));
            fixture.detectChanges();
            expect(getInput(fixture).value).toBe('۲۰۲۶/۲/۱۳');

            typeText(fixture, '۲۰۲۶/۳/۱');
            expect(control.value).toEqual(new Date(2026, 2, 1));
            typeText(fixture, '2026/3/2');
            expect(control.value).toEqual(new Date(2026, 2, 2));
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
            expect(control.getError('owlDateTimeParse')).toEqual({ text: '2/1/2026 - x' });

            // The error has the text as it is now
            typeText(fixture, '2/1/2026 - xy');
            expect(control.getError('owlDateTimeParse')).toEqual({ text: '2/1/2026 - xy' });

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
        <input [formControl]="control" [owlDateTime]="d" [strictFormat]="strict()" [min]="min()" [max]="max()"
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
    readonly max = signal<Date | null>(null);
    /** The values of the dateTimeInput events */
    readonly inputs = signal<OwlDateTimeInputEvent<Date>['value'][]>([]);

    addInput(value: OwlDateTimeInputEvent<Date>['value']): void {
        this.inputs.update(inputs => [...inputs, value]);
    }
}

@Component({
    template: `
        <input [formControl]="control" [owlDateTime]="d" selectMode="range" [strictFormat]="true" [max]="max()">
        <owl-date-time [pickerType]="pickerType()" #d />
    `,
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS]
})
class RangeInput {
    readonly control = new FormControl<(Date | null)[] | null>(null);
    readonly pickerType = signal<PickerType>('calendar');
    readonly max = signal<Date | null>(null);
}

@Component({
    template: `
        <input [formControl]="control" [owlDateTime]="d" [strictFormat]="true" [min]="min()">
        <owl-date-time [pickerType]="'calendar'" #d />
    `,
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS]
})
class UnixInput {
    readonly control = new FormControl<number | null>(null);
    readonly min = signal<number | null>(null);
}

@Component({
    template: `
        @if (show()) {
            <input [owlDateTime]="d">
        }
        <owl-date-time #d />
    `,
    imports: [OWL_DATE_TIME_IMPORTS]
})
class ToggledInput {
    readonly show = signal(true);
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
