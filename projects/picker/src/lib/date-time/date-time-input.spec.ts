import { Component, Injectable, Provider, signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import {
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    dispatchMouseEvent,
    fields,
    NGX_DATE_TIME_IMPORTS,
} from '../../test-helpers';
import { DateTimeAdapter, NGX_DATE_TIME_LOCALE } from './adapters/date-time-adapter';
import { NGX_DATE_TIME_FORMATS } from './adapters/date-time-format';
import { NGX_INTL_FORMATS } from './adapters/intl-format';
import { NativeDateAdapter, toLocalFields } from './adapters/native-date/native-date-adapter';
import { provideNgxNativeDateAdapter } from './adapters/native-date/provide-native-date-adapter';
import { provideNgxUnixTimestampAdapter } from './adapters/unix-timestamp/provide-unix-timestamp-adapter';
import { NgxDateTime } from './date-time';
import { NgxPickerType } from './date-time-base';
import { NgxDateTimeContainer } from './date-time-container';
import { NgxDateTimeInput, NgxDateTimeInputEvent } from './date-time-input';
import { provideNgxDateTime } from './options';

describe('NgxDateTimeInput', () => {
    const RU: Provider = { provide: NGX_DATE_TIME_LOCALE, useValue: 'ru-RU' };
    const NL: Provider = { provide: NGX_DATE_TIME_LOCALE, useValue: 'nl-NL' };

    function createComponent<C>(
        component: Type<C>,
        providers: Provider[] = [],
        setup?: (instance: C) => void,
    ): ComponentFixture<C> {
        TestBed.configureTestingModule({
            imports: [component],
            providers: [provideNgxNativeDateAdapter(), ...providers],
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

    describe('the years of the format', () => {
        const picker = (fixture: ComponentFixture<unknown>): NgxDateTime<Date> =>
            fixture.debugElement.query(By.directive(NgxDateTime)).componentInstance;

        it('should take the years that a 4-digit year shows and reads back', () => {
            const fixture = createComponent(SingleInput);
            const control = fixture.componentInstance.control;

            control.setValue(new Date(999, 11, 31));
            expect(control.hasError('ngxDateTimeMin')).toBe(true);

            control.setValue(new Date(1000, 0, 1));
            expect(control.valid).toBe(true);

            control.setValue(new Date(9999, 11, 31, 23, 59, 59));
            expect(control.valid).toBe(true);

            control.setValue(new Date(10000, 0, 1));
            expect(control.hasError('ngxDateTimeMax')).toBe(true);

            expect(picker(fixture).minDateTime()).toEqual(new Date(1000, 0, 1));
            expect(picker(fixture).maxDateTime()).toEqual(new Date(9999, 11, 31, 23, 59, 59));
            expect(getInput(fixture).getAttribute('min')).toBe('1000-01-01T00:00:00');
            expect(getInput(fixture).getAttribute('max')).toBe('9999-12-31T23:59:59');
        });

        it('should let min and max only narrow the years of the format', () => {
            const fixture = createComponent(SingleInput, [], c => {
                c.min.set(new Date(500, 0, 1));
                c.max.set(new Date(12000, 0, 1));
            });
            const { control, min, max } = fixture.componentInstance;

            // A min before the years of the format and a max after them do not widen them
            control.setValue(new Date(999, 11, 31));
            expect(control.hasError('ngxDateTimeMin')).toBe(true);
            control.setValue(new Date(10000, 0, 1));
            expect(control.hasError('ngxDateTimeMax')).toBe(true);
            expect(picker(fixture).minDateTime()).toEqual(new Date(1000, 0, 1));
            expect(picker(fixture).maxDateTime()).toEqual(new Date(9999, 11, 31, 23, 59, 59));

            min.set(new Date(2026, 0, 10));
            max.set(new Date(2026, 0, 20));
            fixture.detectChanges();

            expect(picker(fixture).minDateTime()).toEqual(new Date(2026, 0, 10));
            expect(picker(fixture).maxDateTime()).toEqual(new Date(2026, 0, 20));
            control.setValue(new Date(2026, 0, 9));
            expect(control.hasError('ngxDateTimeMin')).toBe(true);
            control.setValue(new Date(2026, 0, 21));
            expect(control.hasError('ngxDateTimeMax')).toBe(true);
            control.setValue(new Date(2026, 0, 15));
            expect(control.valid).toBe(true);
        });

        it('should take the hundred years around the current one for a 2-digit year', () => {
            const year = new Date().getFullYear();
            const fixture = createComponent(SingleInput, [
                provideNgxNativeDateAdapter({
                    datePickerInput: { year: '2-digit', month: 'numeric', day: 'numeric' },
                }),
            ]);
            const control = fixture.componentInstance.control;

            expect(picker(fixture).minDateTime()).toEqual(new Date(year - 49, 0, 1));
            expect(picker(fixture).maxDateTime()).toEqual(new Date(year + 50, 11, 31, 23, 59, 59));

            // Every year of them is read back as it is shown
            for (const value of [
                new Date(year - 49, 0, 1),
                new Date(year, 5, 15),
                new Date(year + 50, 11, 31),
            ]) {
                control.setValue(value);
                const text = getInput(fixture).value;
                control.setValue(null);

                typeText(fixture, text);

                expect(control.value, text).toEqual(value);
                expect(control.valid, text).toBe(true);
            }

            // The two digits of a year out of them are the ones of another year
            control.setValue(new Date(year - 50, 5, 15));
            expect(control.hasError('ngxDateTimeMin')).toBe(true);
            control.setValue(new Date(year + 51, 5, 15));
            expect(control.hasError('ngxDateTimeMax')).toBe(true);
        });

        it('should take any year for a format without one', () => {
            const fixture = createComponent(SingleInput, [], c => c.pickerType.set('time'));
            const control = fixture.componentInstance.control;

            control.setValue(new Date(999, 11, 31, 13, 5));

            expect(control.valid).toBe(true);
            expect(picker(fixture).minDateTime()).toBeNull();
            expect(picker(fixture).maxDateTime()).toBeNull();
            expect(getInput(fixture).hasAttribute('min')).toBe(false);

            // The typed time keeps the date of the value
            typeText(fixture, '2:15 PM');
            expect(control.value).toEqual(new Date(999, 11, 31, 14, 15));
        });

        it('should follow the format when the type of the picker changes', () => {
            const fixture = createComponent(SingleInput, [], c => c.pickerType.set('time'));

            fixture.componentInstance.pickerType.set('dateTime');
            fixture.detectChanges();

            expect(picker(fixture).minDateTime()).toEqual(new Date(1000, 0, 1));
        });
    });

    describe('popup', () => {
        async function open(
            fixture: ComponentFixture<unknown>,
        ): Promise<NgxDateTimeContainer<Date>> {
            fixture.debugElement.query(By.directive(NgxDateTime)).componentInstance.open();
            fixture.detectChanges();
            await fixture.whenStable();
            return fixture.debugElement.query(By.directive(NgxDateTimeContainer)).componentInstance;
        }

        function clickDay(label: string): void {
            dispatchMouseEvent(
                document.querySelector(`.ngx-dt-calendar-cell[aria-label="${label}"]`),
                'click',
            );
        }

        async function clickSet(fixture: ComponentFixture<unknown>): Promise<void> {
            dispatchMouseEvent(
                document.querySelectorAll('.ngx-dt-container-control-button')[1],
                'click',
            );
            fixture.detectChanges();
            await fixture.whenStable();
        }

        function pressKey(key: string): void {
            dispatchKeyboardEvent(
                document.querySelector('.ngx-dt-calendar-month-table tbody'),
                'keydown',
                key,
            );
        }

        it('should keep a range in order when both ends are the same day', async () => {
            const fixture = createComponent(RangeInput, [], c => {
                c.pickerType.set('dateTime');
                c.control.setValue([new Date(2026, 0, 1, 18), new Date(2026, 0, 3, 9)]);
            });
            await open(fixture);

            clickDay('January 5, 2026');
            fixture.detectChanges();
            clickDay('January 5, 2026');
            fixture.detectChanges();
            await clickSet(fixture);

            // The 'to' keeps its 09:00 only while it is not before the 'from'
            expect(fixture.componentInstance.control.value).toEqual([
                new Date(2026, 0, 5, 18),
                new Date(2026, 0, 5, 18),
            ]);
            expect(fixture.componentInstance.control.valid).toBe(true);
        });

        it('should confirm the selected date when the calendar has moved to a date that cannot be selected', async () => {
            const fixture = createComponent(SingleInput, [], c => {
                c.pickerType.set('dateTime');
                // The working days
                c.filter.set(date => !!date && date.getDay() !== 0 && date.getDay() !== 6);
                c.control.setValue(new Date(2026, 1, 2, 9));
            });
            await open(fixture);

            clickDay('February 17, 2026');
            fixture.detectChanges();
            // May 17, 2026 is a Sunday
            for (let month = 0; month < 3; month++) {
                dispatchMouseEvent(
                    document.querySelector('button[aria-label="Next month"]'),
                    'click',
                );
                fixture.detectChanges();
            }
            await clickSet(fixture);

            expect(fixture.componentInstance.control.value).toEqual(new Date(2026, 1, 17, 9));
        });

        it('should give back the end of a range that is not changed as it is', async () => {
            // The date and time on the clock have no milliseconds: a date made of them has none
            const to = new Date(2026, 0, 3, 9, 0, 0, 250);
            const fixture = createComponent(RangeInput, [], c => {
                c.pickerType.set('dateTime');
                c.control.setValue([new Date(2026, 0, 1, 18), to]);
            });
            await open(fixture);

            // The hour of the 'from' up
            document
                .querySelector<HTMLButtonElement>('.ngx-dt-timer .ngx-dt-control-arrow-button')!
                .click();
            fixture.detectChanges();
            await clickSet(fixture);

            const [from, sameTo] = fixture.componentInstance.control.value!;
            expect(from).toEqual(new Date(2026, 0, 1, 19));
            expect(sameTo).toBe(to);
        });

        it('should keep the end of a range before the max', async () => {
            const max = new Date(2026, 0, 10, 12);
            const fixture = createComponent(RangeInput, [], c => {
                c.pickerType.set('dateTime');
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
                c.pickerType.set('dateTime');
                c.min.set(min);
            });
            await open(fixture);

            await clickSet(fixture);

            expect(fixture.componentInstance.control.value).toEqual(min);
            expect(fixture.componentInstance.control.valid).toBe(true);
        });

        it('should set the day the picker of dates shows, without a time', async () => {
            const fixture = createComponent(
                SingleInput,
                [provideNgxDateTime({ pickerMode: 'dialog' })],
                // The picker shows the last day it can select: the day of the max, whatever its time
                c => c.max.set(new Date(2000, 0, 10, 15, 30)),
            );
            await open(fixture);

            await clickSet(fixture);

            expect(fixture.componentInstance.control.value).toEqual(new Date(2000, 0, 10));
            expect(fixture.componentInstance.control.valid).toBe(true);
        });

        it('should not step the time of a picker of times past the time of the max', async () => {
            const fixture = createComponent(SingleInput, [], c => {
                c.pickerType.set('time');
                // The max of another day: its time counts
                c.max.set(new Date(2020, 0, 1, 17));
                c.control.setValue(new Date(2026, 2, 5, 16, 30));
            });
            await open(fixture);

            const [hourUp, hourDown] = document.querySelectorAll<HTMLButtonElement>(
                '.ngx-dt-timer-box:first-child .ngx-dt-control-arrow-button',
            );
            expect(hourUp.disabled).toBe(true);
            expect(hourDown.disabled).toBe(false);
        });

        it('should keep the time when the keyboard moves to the day of the max', async () => {
            const fixture = createComponent(SingleInput, [], c => {
                c.pickerType.set('dateTime');
                c.max.set(new Date(2026, 0, 10, 20));
                c.control.setValue(new Date(2026, 0, 9, 15));
            });
            const container = await open(fixture);

            pressKey('ArrowRight');
            fixture.detectChanges();
            expect(container.pickerMoment()).toEqual(fields(2026, 0, 10, 15));

            // Past the max it stays on its day
            pressKey('ArrowRight');
            fixture.detectChanges();
            expect(container.pickerMoment()).toEqual(fields(2026, 0, 10, 15));
        });

        it('should keep the time when the keyboard comes back from the day of the min', async () => {
            const fixture = createComponent(SingleInput, [], c => {
                c.pickerType.set('dateTime');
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

            expect(container.pickerMoment()).toEqual(fields(2026, 0, 6, 10));
        });

        it('should give the timer the clock of a format that has its own one', async () => {
            const fixture = createComponent(
                SingleInput,
                [
                    {
                        provide: NGX_DATE_TIME_FORMATS,
                        useValue: {
                            ...NGX_INTL_FORMATS,
                            dateTimePickerInput: {
                                ...NGX_INTL_FORMATS.dateTimePickerInput,
                                hour12: false,
                            },
                        },
                    },
                ],
                c => {
                    c.pickerType.set('dateTime');
                    c.control.setValue(new Date(2026, 0, 9, 15, 5));
                },
            );
            await open(fixture);

            // en-US has the 12-hour clock, the format has the 24-hour one
            expect(getInput(fixture).value).toBe('1/9/2026, 15:05');
            expect(document.querySelector('.ngx-dt-timer-hour12')).toBeNull();
            expect(document.querySelector<HTMLInputElement>('.ngx-dt-timer-input')!.value).toBe(
                '15',
            );

            // The hour12Timer input is for the timer, the format keeps its clock
            fixture.componentInstance.hour12Timer.set(true);
            fixture.detectChanges();
            expect(document.querySelector('.ngx-dt-timer-hour12')).not.toBeNull();
            expect(getInput(fixture).value).toBe('1/9/2026, 15:05');
        });

        it('should take another input after its input is destroyed', () => {
            const fixture = createComponent(ToggledInput);

            fixture.componentInstance.show.set(false);
            fixture.detectChanges();
            fixture.componentInstance.show.set(true);
            fixture.detectChanges();

            const picker: NgxDateTime<Date> = fixture.debugElement.query(
                By.directive(NgxDateTime),
            ).componentInstance;
            expect(picker.dtInput?.elementRef.nativeElement).toBe(getInput(fixture));
        });

        it('should select the day of a min that has a time, at its start in a picker of dates', async () => {
            const fixture = createComponent(SingleInput, [], c => {
                c.control.setValue(new Date(2026, 1, 20));
                c.min.set(new Date(2026, 1, 10, 10, 30));
            });
            await open(fixture);

            clickDay('February 10, 2026');
            fixture.detectChanges();
            await fixture.whenStable();

            // As the typed date
            expect(fixture.componentInstance.control.value).toEqual(new Date(2026, 1, 10));
            expect(fixture.componentInstance.control.valid).toBe(true);
        });

        it('should select the min itself on its day in a picker with the time', async () => {
            const min = new Date(2026, 1, 10, 10, 30);
            const fixture = createComponent(SingleInput, [], c => {
                c.pickerType.set('dateTime');
                c.control.setValue(new Date(2026, 1, 20));
                c.min.set(min);
            });
            await open(fixture);

            clickDay('February 10, 2026');
            fixture.detectChanges();
            await clickSet(fixture);

            expect(fixture.componentInstance.control.value).toEqual(min);
            expect(fixture.componentInstance.control.valid).toBe(true);
        });

        it('should validate the times of the day of a min and a max in a picker of times', () => {
            const fixture = createComponent(SingleInput, [], c => {
                c.pickerType.set('time');
                // On another day than the value: their dates do not count
                c.min.set(new Date(2020, 0, 1, 9));
                c.max.set(new Date(2020, 0, 1, 17));
            });
            const control = fixture.componentInstance.control;

            typeText(fixture, '10:30 AM');
            expect(control.valid).toBe(true);
            typeText(fixture, '8:00 AM');
            expect(control.hasError('ngxDateTimeMin')).toBe(true);
            typeText(fixture, '6:00 PM');
            expect(control.hasError('ngxDateTimeMax')).toBe(true);

            control.setValue(new Date(2026, 2, 5, 17));
            expect(control.valid).toBe(true);
        });

        it('should validate the days of a min and a max that have a time in a picker of dates', () => {
            const fixture = createComponent(SingleInput, [], c => {
                c.min.set(new Date(2026, 1, 10, 10, 30));
                c.max.set(new Date(2026, 1, 20, 9));
            });
            const control = fixture.componentInstance.control;

            typeText(fixture, '2/10/2026');
            expect(control.value).toEqual(new Date(2026, 1, 10));
            expect(control.valid).toBe(true);

            control.setValue(new Date(2026, 1, 20, 18));
            expect(control.valid).toBe(true);

            typeText(fixture, '2/9/2026');
            expect(control.hasError('ngxDateTimeMin')).toBe(true);
            typeText(fixture, '2/21/2026');
            expect(control.hasError('ngxDateTimeMax')).toBe(true);
        });

        it('should select a month with Enter when the popup closes at once', async () => {
            const fixture = createComponent(SingleInput, [], c => {
                c.control.setValue(new Date(2026, 1, 20));
                c.yearOnly.set(true);
            });
            await open(fixture);

            dispatchKeyboardEvent(
                document.querySelector('.ngx-dt-calendar-year-table tbody'),
                'keydown',
                'Enter',
            );
            fixture.detectChanges();
            await fixture.whenStable();

            expect(fixture.componentInstance.control.value).toEqual(new Date(2026, 1, 1));
            expect(document.querySelector('ngx-date-time-container')).toBeNull();
        });

        it('should select a year with Enter when the popup closes at once', async () => {
            const fixture = createComponent(SingleInput, [], c => {
                c.control.setValue(new Date(2026, 1, 20));
                c.multiYearOnly.set(true);
            });
            await open(fixture);

            dispatchKeyboardEvent(
                document.querySelector('.ngx-dt-calendar-multi-year-table tbody'),
                'keydown',
                'Enter',
            );
            fixture.detectChanges();
            await fixture.whenStable();

            expect(fixture.componentInstance.control.value).toEqual(new Date(2026, 0, 1));
            expect(document.querySelector('ngx-date-time-container')).toBeNull();
        });
    });

    describe('with the Unix timestamp adapter', () => {
        const UNIX = provideNgxUnixTimestampAdapter();

        function openPicker(fixture: ComponentFixture<unknown>): NgxDateTime<number> {
            const picker: NgxDateTime<number> = fixture.debugElement.query(
                By.directive(NgxDateTime),
            ).componentInstance;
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

            // A picker of dates: the day before
            control.setValue(-86_400_000);
            expect(control.hasError('ngxDateTimeMin')).toBe(true);

            control.setValue(0);
            expect(control.valid).toBe(true);
        });

        it('should set ngxDateTimeParse for text that is not a date', () => {
            const fixture = createComponent(UnixInput, UNIX);
            const control = fixture.componentInstance.control;

            typeText(fixture, '1/5/2026');
            expect(control.value).toBe(new Date(2026, 0, 5).getTime());

            typeText(fixture, '1/5/20x6');
            expect(control.value).toBeNull();
            expect(control.hasError('ngxDateTimeParse')).toBe(true);
        });

        it('should open at the timestamp 0 and show it selected', async () => {
            const fixture = createComponent(UnixInput, UNIX, c => c.control.setValue(0));
            openPicker(fixture);
            await fixture.whenStable();

            const container: NgxDateTimeContainer<number> = fixture.debugElement.query(
                By.directive(NgxDateTimeContainer),
            ).componentInstance;
            expect(container.pickerMoment()).toEqual(toLocalFields(new Date(0)));
            expect(
                document.querySelector('.ngx-dt-calendar-cell-selected')!.textContent!.trim(),
            ).toBe(String(new Date(0).getDate()));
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
            const control = fixture.componentInstance.control as unknown as FormControl<
                (number | undefined)[]
            >;

            control.setValue([0, undefined]);
            fixture.detectChanges();
            expect(getInput(fixture).value).toBe(`${new Date(0).toLocaleDateString('en-US')} - `);
            expect(control.valid).toBe(true);

            // An array of one end only
            control.setValue([0]);
            fixture.detectChanges();
            expect(getInput(fixture).value).toBe(`${new Date(0).toLocaleDateString('en-US')} - `);

            const picker: NgxDateTime<number> = fixture.debugElement.query(
                By.directive(NgxDateTime),
            ).componentInstance;
            picker.open();
            fixture.detectChanges();
            await fixture.whenStable();
            const container: NgxDateTimeContainer<number> = fixture.debugElement.query(
                By.directive(NgxDateTimeContainer),
            ).componentInstance;
            expect(container.pickerMoment()).toEqual(toLocalFields(new Date(0)));
            expect(
                document.querySelector('.ngx-dt-container-from .ngx-dt-container-info-value')!
                    .textContent,
            ).toBe(new Date(0).toLocaleDateString('en-US'));
            expect(
                document.querySelector('.ngx-dt-container-to .ngx-dt-container-info-value')!
                    .textContent,
            ).toBe('');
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

    describe('with a format of the Intl styles', () => {
        const withFormat = (dateTimePickerInput: Intl.DateTimeFormatOptions): Provider[] => [
            {
                provide: NGX_DATE_TIME_FORMATS,
                useValue: { ...NGX_INTL_FORMATS, dateTimePickerInput },
            },
            provideNgxDateTime({ showSecondsTimer: true }),
        ];
        const setup = (component: SingleInput): void => {
            component.pickerType.set('dateTime');
            component.control.setValue(new Date(2026, 0, 5, 13, 4, 9));
        };

        it('should write the seconds of the timer with the time style', () => {
            const fixture = createComponent(
                SingleInput,
                withFormat({ dateStyle: 'short', timeStyle: 'short' }),
                setup,
            );

            expect(getInput(fixture).value).toMatch(/^1\/5\/26, 1:04:09\sPM$/);
        });

        it('should add no time to a date style', () => {
            const fixture = createComponent(SingleInput, withFormat({ dateStyle: 'short' }), setup);

            expect(getInput(fixture).value).toBe('1/5/26');
        });
    });

    it('should give one format to the pickers with the same timer', () => {
        const fixture = createComponent(
            SingleInput,
            [provideNgxDateTime({ showSecondsTimer: true })],
            c => c.pickerType.set('dateTime'),
        );
        const picker: NgxDateTime<Date> = fixture.debugElement.query(
            By.directive(NgxDateTime),
        ).componentInstance;
        const format = picker.formatString();
        expect(format).toEqual({ ...NGX_INTL_FORMATS.dateTimePickerInput, second: 'numeric' });

        fixture.componentInstance.hour12Timer.set(true);
        fixture.detectChanges();
        expect(picker.formatString()).toEqual({
            ...NGX_INTL_FORMATS.dateTimePickerInput,
            second: 'numeric',
            hour12: true,
        });

        fixture.componentInstance.hour12Timer.set(null);
        fixture.detectChanges();
        expect(picker.formatString()).toBe(format);
    });

    describe('range modes', () => {
        it('should take a value that is not an array as an empty range', () => {
            const fixture = createComponent(RangeInput);
            const control = fixture.componentInstance.control as FormControl<unknown>;

            expect(() => control.setValue('2026-01-05')).not.toThrow();
            expect(getInput(fixture).value).toBe('');
            expect(control.valid).toBe(true);
        });

        it('should not ask the filter, which is for the single mode', () => {
            /** An adapter that takes an array for a date */
            @Injectable()
            class ArrayAdapter extends NativeDateAdapter {
                override deserialize(value: unknown): Date | null {
                    return super.deserialize(Array.isArray(value) ? value[0] : value);
                }
            }
            const filter = vi.fn(() => false);
            const fixture = createComponent(
                RangeInput,
                [{ provide: DateTimeAdapter, useClass: ArrayAdapter }],
                c => c.filter.set(filter),
            );
            const control = fixture.componentInstance.control;

            control.setValue([new Date(2026, 0, 5), new Date(2026, 0, 7)]);

            expect(control.hasError('ngxDateTimeFilter')).toBe(false);
            expect(filter).not.toHaveBeenCalled();
        });

        it('should keep the other end of a range of two inputs on one form control', () => {
            const fixture = createComponent(FromToInputs);
            const control = fixture.componentInstance.range;
            const [fromInput, toInput] = fixture.debugElement
                .queryAll(By.directive(NgxDateTimeInput))
                .map(element => element.injector.get(NgxDateTimeInput));
            const [fromElement, toElement] = fixture.nativeElement.querySelectorAll('input');
            const type = (element: HTMLInputElement, text: string) => {
                element.value = text;
                dispatchFakeEvent(element, 'input');
                fixture.detectChanges();
            };
            const times = (values: (Date | null)[]) => values.map(date => date?.getTime() ?? null);
            const jan9 = new Date(2026, 0, 9).getTime();
            const jan18 = new Date(2026, 0, 18).getTime();

            // The control does not write the value of one input to the other one: the input takes it
            type(fromElement, '1/9/2026');
            expect(times(control.value)).toEqual([jan9, null]);
            expect(times(toInput.currentValues())).toEqual([jan9, null]);

            // So the 'to' keeps the 'from'
            type(toElement, '1/18/2026');
            expect(times(control.value)).toEqual([jan9, jan18]);
            expect(times(fromInput.currentValues())).toEqual([jan9, jan18]);
            expect(fromElement.value).toBe('1/9/2026');

            // A value of the code goes to both inputs, as before
            control.setValue([new Date(2026, 1, 2), null]);
            fixture.detectChanges();
            expect(fromElement.value).toBe('2/2/2026');
            expect(toElement.value).toBe('');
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
                [new Date(2026, 1, 1), null],
            ]);
        });
    });

    describe('typed text', () => {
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

        it('should pass null and set ngxDateTimeParse for the text in another format', () => {
            const fixture = createComponent(SingleInput);
            const control = fixture.componentInstance.control;

            for (const text of ['Jan 16 2024', '2026-02-13', '2/13/2026, 1:05 PM']) {
                fixture.componentInstance.inputs.set([]);
                typeText(fixture, text);

                expect(control.value, text).toBeNull();
                expect(control.errors, text).toEqual({ ngxDateTimeParse: { text } });
                expect(fixture.componentInstance.inputs(), text).toEqual([null]);
            }
        });

        it('should pass null and set ngxDateTimeParse unless the year has 4 digits', () => {
            const fixture = createComponent(SingleInput);
            const control = fixture.componentInstance.control;

            for (const text of ['1/1/2', '1/1/20', '1/1/202', '1/1/12026']) {
                typeText(fixture, text);

                expect(control.value, text).toBeNull();
                expect(control.hasError('ngxDateTimeParse'), text).toBe(true);
            }

            typeText(fixture, '1/1/2026');
            expect(control.value).toEqual(new Date(2026, 0, 1));
            expect(control.valid).toBe(true);
        });

        it('should pass null and set ngxDateTimeParse for a year before 1000', () => {
            const fixture = createComponent(SingleInput);
            const control = fixture.componentInstance.control;

            for (const text of ['1/1/0999', '12/31/0999', '1/1/0000']) {
                typeText(fixture, text);

                expect(control.value, text).toBeNull();
                expect(control.errors, text).toEqual({ ngxDateTimeParse: { text } });
            }

            fixture.componentInstance.yearOnly.set(true);
            fixture.detectChanges();
            typeText(fixture, '1/0999');
            expect(control.value).toBeNull();
            expect(control.hasError('ngxDateTimeParse')).toBe(true);

            fixture.componentInstance.yearOnly.set(false);
            fixture.componentInstance.multiYearOnly.set(true);
            fixture.detectChanges();
            typeText(fixture, '0999');
            expect(control.value).toBeNull();
            expect(control.hasError('ngxDateTimeParse')).toBe(true);

            typeText(fixture, '1000');
            expect(control.value).toEqual(new Date(1000, 0, 1));
            expect(control.valid).toBe(true);
        });

        it('should show and parse the time in the clock of hour12Timer, null takes the one of the locale', () => {
            const fixture = createComponent(SingleInput, [], c => c.pickerType.set('dateTime'));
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
            expect(control.hasError('ngxDateTimeParse')).toBe(true);
        });

        it('should show the time of a day-first locale in the 12-hour clock with hour12Timer', () => {
            const fixture = createComponent(SingleInput, [RU], c => {
                c.pickerType.set('time');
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
            const fixture = createComponent(SingleInput, [
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'fa' },
            ]);
            const control = fixture.componentInstance.control;

            control.setValue(new Date(2026, 1, 13));
            fixture.detectChanges();
            expect(getInput(fixture).value).toBe('۲۰۲۶/۲/۱۳');

            typeText(fixture, '۲۰۲۶/۳/۱');
            expect(control.value).toEqual(new Date(2026, 2, 1));
            typeText(fixture, '2026/3/2');
            expect(control.value).toEqual(new Date(2026, 2, 2));
        });

        it('should pass null and set ngxDateTimeParse for a date that does not exist', () => {
            const fixture = createComponent(SingleInput);
            const control = fixture.componentInstance.control;

            typeText(fixture, '2/31/2026');

            expect(control.value).toBeNull();
            expect(control.hasError('ngxDateTimeParse')).toBe(true);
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
            const fixture = createComponent(SingleInput, [], c => c.pickerType.set('dateTime'));
            const control = fixture.componentInstance.control;

            typeText(fixture, '2/13/2026, 1:05 PM');

            expect(control.value).toEqual(new Date(2026, 1, 13, 13, 5));
            expect(control.valid).toBe(true);
        });

        it('should keep the date of the value when the time is typed', () => {
            const fixture = createComponent(SingleInput, [], c => c.pickerType.set('time'));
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
            expect(control.hasError('ngxDateTimeParse')).toBe(true);
        });

        it('should show and parse the year of a picker with multiYearOnly', () => {
            const fixture = createComponent(SingleInput, [], c => c.multiYearOnly.set(true));
            const control = fixture.componentInstance.control;
            control.setValue(new Date(2026, 8, 15));
            fixture.detectChanges();
            expect(getInput(fixture).value).toBe('2026');

            typeText(fixture, '2027');
            expect(control.value).toEqual(new Date(2027, 0, 1));
        });

        it('should take the date format for a month or a year when the formats have none', () => {
            const fixture = createComponent(
                SingleInput,
                [
                    {
                        provide: NGX_DATE_TIME_FORMATS,
                        useValue: {
                            ...NGX_INTL_FORMATS,
                            monthPickerInput: undefined,
                            yearPickerInput: undefined,
                        },
                    },
                ],
                c => c.yearOnly.set(true),
            );
            fixture.componentInstance.control.setValue(new Date(2026, 8, 15));
            fixture.detectChanges();

            expect(getInput(fixture).value).toBe('9/15/2026');
        });

        it('should parse back the text that the picker shows', () => {
            for (const providers of [[], [RU]]) {
                const fixture = createComponent(SingleInput, providers, c =>
                    c.pickerType.set('dateTime'),
                );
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
            expect(control.hasError('ngxDateTimeParse')).toBe(true);
        });

        it('should set ngxDateTimeParse in range mode when the values stay the same', () => {
            const fixture = createComponent(RangeInput);
            const control = fixture.componentInstance.control;

            typeText(fixture, '2/1/2026 -');
            expect(control.value).toEqual([new Date(2026, 1, 1), null]);
            expect(control.valid).toBe(true);

            typeText(fixture, '2/1/2026 - x');
            expect(control.value).toEqual([new Date(2026, 1, 1), null]);
            expect(control.getError('ngxDateTimeParse')).toEqual({ text: '2/1/2026 - x' });

            // The error has the text as it is now
            typeText(fixture, '2/1/2026 - xy');
            expect(control.getError('ngxDateTimeParse')).toEqual({ text: '2/1/2026 - xy' });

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

        it('should take no text but the one of the format', () => {
            const fixture = createComponent(SingleInput);
            const control = fixture.componentInstance.control;

            for (const text of ['Jan 16 2024', '2024-01-16', '2024-01-16T10:30:00Z']) {
                typeText(fixture, text);

                expect(control.value, text).toBeNull();
                expect(control.hasError('ngxDateTimeParse'), text).toBe(true);
            }
        });
    });
});

@Component({
    template: `
        <input
            [formControl]="control"
            [ngxDateTime]="d"
            [min]="min()"
            [max]="max()"
            [ngxDateTimeFilter]="filter()"
            (dateTimeInput)="addInput($event.value)"
        />
        <ngx-date-time
            [pickerType]="pickerType()"
            [yearOnly]="yearOnly()"
            [multiYearOnly]="multiYearOnly()"
            [hour12Timer]="hour12Timer()"
            #d
        />
    `,
    imports: [FormsModule, ReactiveFormsModule, NGX_DATE_TIME_IMPORTS],
})
class SingleInput {
    readonly control = new FormControl<Date | null>(null);
    readonly pickerType = signal<NgxPickerType>('date');
    readonly yearOnly = signal(false);
    readonly multiYearOnly = signal(false);
    readonly hour12Timer = signal<boolean | null>(null);
    readonly min = signal<Date | null>(null);
    readonly max = signal<Date | null>(null);
    readonly filter = signal<((date: Date | null) => boolean) | null>(null);
    /** The values of the dateTimeInput events */
    readonly inputs = signal<NgxDateTimeInputEvent<Date>['value'][]>([]);

    addInput(value: NgxDateTimeInputEvent<Date>['value']): void {
        this.inputs.update(inputs => [...inputs, value]);
    }
}

@Component({
    template: `
        <input
            [formControl]="control"
            [ngxDateTime]="d"
            selectMode="range"
            [max]="max()"
            [ngxDateTimeFilter]="filter()"
        />
        <ngx-date-time [pickerType]="pickerType()" #d />
    `,
    imports: [FormsModule, ReactiveFormsModule, NGX_DATE_TIME_IMPORTS],
})
class RangeInput {
    readonly control = new FormControl<(Date | null)[] | null>(null);
    readonly pickerType = signal<NgxPickerType>('date');
    readonly max = signal<Date | null>(null);
    readonly filter = signal<((date: Date | null) => boolean) | null>(null);
}

/** The 'from' and the 'to' of one range in two inputs on one form control */
@Component({
    template: `
        <input [formControl]="range" [ngxDateTime]="from" selectMode="rangeFrom" />
        <ngx-date-time pickerType="date" #from />
        <input [formControl]="range" [ngxDateTime]="to" selectMode="rangeTo" />
        <ngx-date-time pickerType="date" #to />
    `,
    imports: [ReactiveFormsModule, NGX_DATE_TIME_IMPORTS],
})
class FromToInputs {
    readonly range = new FormControl<(Date | null)[]>([], { nonNullable: true });
}

@Component({
    template: `
        <input [formControl]="control" [ngxDateTime]="d" [min]="min()" />
        <ngx-date-time pickerType="date" #d />
    `,
    imports: [FormsModule, ReactiveFormsModule, NGX_DATE_TIME_IMPORTS],
})
class UnixInput {
    readonly control = new FormControl<number | null>(null);
    readonly min = signal<number | null>(null);
}

@Component({
    template: `
        @if (show()) {
            <input [ngxDateTime]="d" />
        }
        <ngx-date-time #d />
    `,
    imports: [NGX_DATE_TIME_IMPORTS],
})
class ToggledInput {
    readonly show = signal(true);
}
