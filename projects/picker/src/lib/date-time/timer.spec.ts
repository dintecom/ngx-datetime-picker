import { Component, DebugElement, Injectable, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import {
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    FEB,
    fields,
    JAN,
    NGX_DATE_TIME_IMPORTS,
} from '../../test-helpers';
import { NgxDateTimeFields } from '../utils/date-fields';
import { DateTimeAdapter, NGX_DATE_TIME_LOCALE } from './adapters/date-time-adapter';
import { NGX_DATE_TIME_FORMATS } from './adapters/date-time-format';
import { IntlDateTimeAdapter } from './adapters/intl-date-time-adapter';
import { NGX_INTL_FORMATS } from './adapters/intl-format';
import { provideNgxIsoStringAdapter } from './adapters/iso-string/provide-iso-string-adapter';
import { provideNgxNativeDateAdapter } from './adapters/native-date/provide-native-date-adapter';
import { NgxDateTimeInline } from './date-time-inline';
import { NgxDateTimeIntl } from './date-time-intl';
import { NgxHourInput } from './hour-input';
import { NgxTimer } from './timer';

/** Types the text into the box of the timer, as the user does */
function typeInto(input: HTMLInputElement, text: string): void {
    dispatchFakeEvent(input, 'focusin');
    input.value = text;
    dispatchFakeEvent(input, 'input');
}

describe('NgxTimer', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [StandardTimer],
            providers: [provideNgxNativeDateAdapter()],
        });
    });

    describe('standard timer', () => {
        let fixture: ComponentFixture<StandardTimer>;
        let testComponent: StandardTimer;
        let timerDebugElement: DebugElement;
        let timerElement: HTMLElement;
        let timerInstance: NgxTimer;

        beforeEach(() => {
            fixture = TestBed.createComponent(StandardTimer);
            fixture.detectChanges();

            timerDebugElement = fixture.debugElement.query(By.directive(NgxTimer));
            timerElement = timerDebugElement.nativeElement;
            testComponent = fixture.componentInstance;
            timerInstance = timerDebugElement.componentInstance;
        });

        it('should have two timer boxes if showSecondsTimer set to false', () => {
            const timerBoxes = timerElement.querySelectorAll('ngx-date-time-timer-box');
            expect(timerInstance.showSecondsTimer()).toBeFalsy();
            expect(timerBoxes.length).toBe(2);
        });

        it('should have three timer boxes if showSecondsTimer set to true', () => {
            testComponent.showSecondsTimer.set(true);
            fixture.detectChanges();

            const timerBoxes = timerElement.querySelectorAll('ngx-date-time-timer-box');
            expect(timerInstance.showSecondsTimer()).toBeTruthy();
            expect(timerBoxes.length).toBe(3);
        });

        it('should NOT have the hour12 toggle button if hour12Timer set to false', () => {
            const toggleBtn = timerElement.querySelector('button.ngx-dt-timer-hour12-box');
            expect(timerInstance.hour12Timer()).toBeFalsy();
            expect(toggleBtn).toBeFalsy();
        });

        it('should have the hour12 toggle button if hour12Timer set to true', () => {
            testComponent.hour12Timer.set(true);
            fixture.detectChanges();

            const toggleBtn = timerElement.querySelector('button.ngx-dt-timer-hour12-box');
            expect(timerInstance.hour12Timer()).toBeTruthy();
            expect(toggleBtn).toBeTruthy();
        });

        it('should follow the changes of the labels', () => {
            testComponent.hour12Timer.set(true);
            fixture.detectChanges();

            const intl = TestBed.inject(NgxDateTimeIntl);
            intl.labels.update(labels => ({
                ...labels,
                hour12PMLabel: 'p.m.',
                upHourLabel: 'Plus an hour',
            }));
            fixture.detectChanges();

            // The picker moment is 12:30, in the afternoon
            const toggleBtn = timerElement.querySelector('button.ngx-dt-timer-hour12-box');
            expect(toggleBtn!.textContent.trim()).toBe('p.m.');
            const upHourBtn = timerElement.querySelector(
                'ngx-date-time-timer-box .ngx-dt-control-arrow-button',
            );
            expect(upHourBtn!.getAttribute('aria-label')).toBe('Plus an hour');
        });

        it('should keep the whole line in the input of a box: its field is trimmed to the digits', () => {
            const input = timerElement.querySelector<HTMLInputElement>('.ngx-dt-timer-input')!;
            const field = input.parentElement!;
            expect(field.classList).toContain('ngx-dt-timer-field');
            // The selection of the input takes its line, higher than the digits the field is trimmed to
            expect(getComputedStyle(input).getPropertyValue('text-box-trim')).not.toBe('trim-both');
            expect(input.offsetHeight).toBeGreaterThan(
                parseFloat(getComputedStyle(input).fontSize),
            );
            expect(field.offsetHeight).toBeGreaterThan(input.offsetHeight);
        });

        it('should step the hour with the mouse wheel over its box', () => {
            const hourInput = timerElement.querySelector('.ngx-dt-timer-input');

            // The wheel bubbles, as in a browser: the field around the input takes it
            const wheelUp = new WheelEvent('wheel', {
                deltaY: -100,
                cancelable: true,
                bubbles: true,
            });
            hourInput!.dispatchEvent(wheelUp);
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 13, 30, 30));
            // The page does not scroll
            expect(wheelUp.defaultPrevented).toBe(true);

            hourInput!.dispatchEvent(
                new WheelEvent('wheel', { deltaY: 100, cancelable: true, bubbles: true }),
            );
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 12, 30, 30));
        });

        it('should dispatch an event when a timer arrow button clicked', async () => {
            vi.spyOn(testComponent, 'handleSelectedChange');
            expect(testComponent.handleSelectedChange).not.toHaveBeenCalled();

            testComponent.showSecondsTimer.set(true);
            fixture.detectChanges();

            const arrowBtns = timerElement.querySelectorAll<HTMLButtonElement>(
                'button.ngx-dt-control-arrow-button',
            );
            expect(arrowBtns.length).toBe(6);

            for (const button of arrowBtns) {
                button.click();
                fixture.detectChanges();
                await fixture.whenStable();
            }

            expect(testComponent.handleSelectedChange).toHaveBeenCalledTimes(6);
        });

        it('should dispatch an event when hour12 toggle button clicked', async () => {
            vi.spyOn(testComponent, 'handleSelectedChange');
            expect(testComponent.handleSelectedChange).not.toHaveBeenCalled();

            testComponent.hour12Timer.set(true);
            fixture.detectChanges();

            const toggleBtn = timerElement.querySelector<HTMLButtonElement>(
                'button.ngx-dt-timer-hour12-box',
            );

            toggleBtn!.click();
            fixture.detectChanges();
            await fixture.whenStable();

            expect(testComponent.handleSelectedChange).toHaveBeenCalledTimes(1);
        });

        it('should add or minus stepHour hours when hour arrow button clicked', async () => {
            expect(timerInstance.stepHour()).toBe(1);

            const arrowBtns = timerElement.querySelectorAll<HTMLButtonElement>(
                'button.ngx-dt-control-arrow-button',
            );
            expect(arrowBtns.length).toBe(4);

            arrowBtns[0].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 13, 30, 30));

            arrowBtns[1].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 12, 30, 30));

            testComponent.stepHour.set(2);
            fixture.detectChanges();
            expect(timerInstance.stepHour()).toBe(2);

            arrowBtns[0].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 14, 30, 30));

            arrowBtns[1].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 12, 30, 30));
        });

        it('should add or minus stepMinute minutes when minute arrow button clicked', async () => {
            expect(timerInstance.stepMinute()).toBe(1);

            const arrowBtns = timerElement.querySelectorAll<HTMLButtonElement>(
                'button.ngx-dt-control-arrow-button',
            );
            expect(arrowBtns.length).toBe(4);

            arrowBtns[2].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 12, 31, 30));

            arrowBtns[3].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 12, 30, 30));

            testComponent.stepMinute.set(2);
            fixture.detectChanges();
            expect(timerInstance.stepMinute()).toBe(2);

            arrowBtns[2].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 12, 32, 30));

            arrowBtns[3].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 12, 30, 30));
        });

        it('should add or minus stepSecond seconds when second arrow button clicked', async () => {
            expect(timerInstance.stepSecond()).toBe(1);

            testComponent.showSecondsTimer.set(true);
            fixture.detectChanges();
            const arrowBtns = timerElement.querySelectorAll<HTMLButtonElement>(
                'button.ngx-dt-control-arrow-button',
            );
            expect(arrowBtns.length).toBe(6);

            arrowBtns[4].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 12, 30, 31));

            arrowBtns[5].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 12, 30, 30));

            testComponent.stepSecond.set(2);
            fixture.detectChanges();
            expect(timerInstance.stepSecond()).toBe(2);

            arrowBtns[4].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 12, 30, 32));

            arrowBtns[5].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 12, 30, 30));
        });

        it('should toggle between PM and AM when hour12 toggle button clicked', async () => {
            testComponent.hour12Timer.set(true);
            fixture.detectChanges();

            const toggleBtn = timerElement.querySelector<HTMLButtonElement>(
                'button.ngx-dt-timer-hour12-box',
            );
            expect(toggleBtn!.innerHTML).toContain('PM');

            toggleBtn!.click();
            fixture.detectChanges();
            await fixture.whenStable();

            expect(toggleBtn!.innerHTML).toContain('AM');
            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 0, 30, 30));
        });

        describe('around a change of the clock of the machine', () => {
            // The clocks of America go forward at 02:00 on March 8, 2026 and back at 02:00 on November 1
            const HAS_US_DST = new Date(2026, 2, 8, 2, 30).getHours() !== 2;

            function clickArrow(index: number): void {
                const arrows = timerElement.querySelectorAll<HTMLButtonElement>(
                    'button.ngx-dt-control-arrow-button',
                );
                arrows[index].click();
                fixture.detectChanges();
            }

            function start(moment: NgxDateTimeFields): void {
                testComponent.minDateTime.set(null);
                testComponent.maxDateTime.set(null);
                testComponent.pickerMoment.set(moment);
                fixture.detectChanges();
            }

            it.skipIf(!HAS_US_DST)(
                'should step the hour down over the hour that the clock skips',
                () => {
                    start(fields(2026, 2, 8, 3, 15));

                    clickArrow(1);

                    expect(testComponent.pickerMoment()).toEqual(fields(2026, 2, 8, 1, 15));
                },
            );

            it.skipIf(!HAS_US_DST)(
                'should step the hour up over the hour that the clock skips',
                () => {
                    start(fields(2026, 2, 8, 1, 15));

                    clickArrow(0);

                    expect(testComponent.pickerMoment()).toEqual(fields(2026, 2, 8, 3, 15));
                },
            );

            it.skipIf(!HAS_US_DST)(
                'should step the minute down over the hour that the clock skips',
                () => {
                    start(fields(2026, 2, 8, 3, 0));

                    clickArrow(3);

                    expect(testComponent.pickerMoment()).toEqual(fields(2026, 2, 8, 1, 59));
                },
            );

            it('should step by the clock past the hour that the clock repeats', () => {
                start(fields(2026, 10, 1, 1, 30));

                clickArrow(0);

                // The clock shows 01:30 twice, the date and time on the clock is one
                expect(testComponent.pickerMoment()).toEqual(fields(2026, 10, 1, 2, 30));
            });
        });

        describe('with wrapTimer at the min and the max', () => {
            beforeEach(() => {
                testComponent.wrapTimer.set(true);
                testComponent.minDateTime.set(fields(2018, JAN, 31, 0, 0));
            });

            it('should enable the hour up that wraps to the start of the day', () => {
                testComponent.maxDateTime.set(fields(2018, JAN, 31, 23, 30));
                testComponent.pickerMoment.set(fields(2018, JAN, 31, 23, 0));
                fixture.detectChanges();
                const hourUp = timerElement.querySelectorAll<HTMLButtonElement>(
                    'button.ngx-dt-control-arrow-button',
                )[0];

                expect(hourUp.disabled).toBe(false);
                hourUp.click();
                fixture.detectChanges();
                expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 0, 0));
            });

            it('should disable the minute down that wraps past the max', () => {
                testComponent.maxDateTime.set(fields(2018, JAN, 31, 11, 30));
                testComponent.pickerMoment.set(fields(2018, JAN, 31, 11, 0));
                fixture.detectChanges();
                const minuteDown = timerElement.querySelectorAll<HTMLButtonElement>(
                    'button.ngx-dt-control-arrow-button',
                )[3];

                expect(minuteDown.disabled).toBe(true);
            });
        });

        it('should disable all down arrow button if pickerMoment equals to minDateTime', () => {
            testComponent.showSecondsTimer.set(true);
            fixture.detectChanges();
            const arrowBtns = timerElement.querySelectorAll<HTMLButtonElement>(
                'button.ngx-dt-control-arrow-button',
            );
            expect(arrowBtns.length).toBe(6);

            testComponent.pickerMoment.set(testComponent.minDateTime()!);
            fixture.detectChanges();

            // up arrow buttons
            expect(arrowBtns[0].hasAttribute('disabled')).toBe(false);
            expect(arrowBtns[2].hasAttribute('disabled')).toBe(false);
            expect(arrowBtns[4].hasAttribute('disabled')).toBe(false);

            // down arrow buttons
            expect(arrowBtns[1].hasAttribute('disabled')).toBe(true);
            expect(arrowBtns[3].hasAttribute('disabled')).toBe(true);
            expect(arrowBtns[5].hasAttribute('disabled')).toBe(true);
        });

        it('should disable all up arrow button if pickerMoment equals to maxDateTime', () => {
            testComponent.showSecondsTimer.set(true);
            fixture.detectChanges();
            const arrowBtns = timerElement.querySelectorAll<HTMLButtonElement>(
                'button.ngx-dt-control-arrow-button',
            );
            expect(arrowBtns.length).toBe(6);

            testComponent.pickerMoment.set(testComponent.maxDateTime()!);
            fixture.detectChanges();

            // up arrow buttons
            expect(arrowBtns[0].hasAttribute('disabled')).toBe(true);
            expect(arrowBtns[2].hasAttribute('disabled')).toBe(true);
            expect(arrowBtns[4].hasAttribute('disabled')).toBe(true);

            // down arrow buttons
            expect(arrowBtns[1].hasAttribute('disabled')).toBe(false);
            expect(arrowBtns[3].hasAttribute('disabled')).toBe(false);
            expect(arrowBtns[5].hasAttribute('disabled')).toBe(false);
        });

        it('should not reformat input text while field is focused', async () => {
            const timeCells =
                timerElement.querySelectorAll<HTMLInputElement>('.ngx-dt-timer-input');

            dispatchFakeEvent(timeCells[0], 'focusin');
            timeCells[0].value = '5';
            dispatchFakeEvent(timeCells[0], 'input');

            timeCells[1].value = '8';
            dispatchFakeEvent(timeCells[1], 'input');

            fixture.detectChanges();

            expect(timeCells[0].value).toEqual('5');
            expect(timeCells[1].value).toEqual('8');

            await fixture.whenStable();
        });

        it('should ignore a typed letter', () => {
            vi.spyOn(testComponent, 'handleSelectedChange');
            const [hourCell, minuteCell] =
                timerElement.querySelectorAll<HTMLInputElement>('.ngx-dt-timer-input');

            typeInto(minuteCell, 'x');
            fixture.detectChanges();
            dispatchFakeEvent(minuteCell, 'focusout');
            typeInto(hourCell, 'x');
            fixture.detectChanges();
            dispatchFakeEvent(hourCell, 'focusout');
            fixture.detectChanges();

            expect(testComponent.handleSelectedChange).not.toHaveBeenCalled();
            expect(hourCell.value).toBe('12');
            expect(minuteCell.value).toBe('30');
        });

        it('should not set the time when the focus passes a box without typing', () => {
            vi.spyOn(testComponent, 'handleSelectedChange');
            const [hourCell, minuteCell] =
                timerElement.querySelectorAll<HTMLInputElement>('.ngx-dt-timer-input');

            for (const cell of [hourCell, minuteCell]) {
                dispatchFakeEvent(cell, 'focusin');
                dispatchFakeEvent(cell, 'focusout');
            }
            fixture.detectChanges();

            expect(testComponent.handleSelectedChange).not.toHaveBeenCalled();
        });

        it('should not apply a typed value again after the focus has left its box', () => {
            vi.useFakeTimers();
            try {
                testComponent.pickerMoment.set(fields(2018, JAN, 31, 12, 59, 30));
                fixture.detectChanges();
                const hourCell =
                    timerElement.querySelector<HTMLInputElement>('.ngx-dt-timer-input')!;
                const minuteUp = timerElement.querySelectorAll<HTMLButtonElement>(
                    'button.ngx-dt-control-arrow-button',
                )[2];

                typeInto(hourCell, '5');
                dispatchFakeEvent(hourCell, 'focusout');
                fixture.detectChanges();
                expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 5, 59, 30));

                // The minute carries over to the hour before the debounce of the typed hour ends
                minuteUp.click();
                fixture.detectChanges();
                vi.advanceTimersByTime(5000);
                fixture.detectChanges();

                expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 6, 0, 30));
            } finally {
                vi.useRealTimers();
            }
        });

        it('should take the AM/PM labels of the locale unless they are given', () => {
            testComponent.hour12Timer.set(true);
            fixture.detectChanges();
            const meridiem = () =>
                timerElement.querySelector('button.ngx-dt-timer-hour12-box')!.textContent.trim();
            expect(meridiem()).toBe('PM');

            TestBed.inject(DateTimeAdapter).setLocale('ar-EG');
            fixture.detectChanges();
            expect(meridiem()).toBe('م');

            TestBed.inject(NgxDateTimeIntl).labels.update(labels => ({
                ...labels,
                hour12PMLabel: 'p.m.',
            }));
            fixture.detectChanges();
            expect(meridiem()).toBe('p.m.');
        });

        it('should give the AM/PM button both names, so that it is as wide as the longer one', () => {
            testComponent.hour12Timer.set(true);
            fixture.detectChanges();
            const content = () =>
                timerElement.querySelector<HTMLElement>(
                    'button.ngx-dt-timer-hour12-box .ngx-dt-control-button-content',
                )!;
            expect(content().dataset).toEqual(expect.objectContaining({ am: 'AM', pm: 'PM' }));

            TestBed.inject(NgxDateTimeIntl).labels.update(labels => ({
                ...labels,
                hour12AMLabel: 'a.m.',
            }));
            fixture.detectChanges();
            expect(content().dataset).toEqual(expect.objectContaining({ am: 'a.m.', pm: 'PM' }));
            // The names are in the styles only: the button reads the one of the time
            expect(content().textContent.trim()).toBe('PM');
        });

        it('should take the clock of the locale when hour12Timer is null', () => {
            testComponent.hour12Timer.set(null);
            fixture.detectChanges();
            const hourCell = timerElement.querySelector<HTMLInputElement>('.ngx-dt-timer-input')!;

            // 12:30 of en-US
            expect(timerElement.querySelector('button.ngx-dt-timer-hour12-box')).not.toBeNull();
            testComponent.pickerMoment.set(fields(2018, JAN, 31, 15, 30, 30));
            fixture.detectChanges();
            expect(hourCell.value).toBe('03');

            TestBed.inject(DateTimeAdapter).setLocale('ru-RU');
            fixture.detectChanges();

            expect(timerElement.querySelector('button.ngx-dt-timer-hour12-box')).toBeNull();
            expect(hourCell.value).toBe('15');
        });

        it('should show and take the digits of the locale', () => {
            TestBed.inject(DateTimeAdapter).setLocale('ar-EG');
            testComponent.pickerMoment.set(fields(2018, JAN, 31, 7, 5));
            fixture.detectChanges();
            const [hourCell, minuteCell] =
                timerElement.querySelectorAll<HTMLInputElement>('.ngx-dt-timer-input');

            expect(hourCell.value).toBe('٠٧');
            expect(minuteCell.value).toBe('٠٥');

            // The digits of the locale and the Latin ones
            typeInto(minuteCell, '٤٥');
            dispatchFakeEvent(minuteCell, 'focusout');
            fixture.detectChanges();
            expect(testComponent.pickerMoment().minutes).toBe(45);

            typeInto(minuteCell, '20');
            dispatchFakeEvent(minuteCell, 'focusout');
            fixture.detectChanges();
            expect(testComponent.pickerMoment().minutes).toBe(20);
        });

        it('should step a typed hour in the PM of the value in the hour12Timer mode', () => {
            testComponent.hour12Timer.set(true);
            testComponent.pickerMoment.set(fields(2018, JAN, 31, 19, 0, 0));
            fixture.detectChanges();
            const hourCell = timerElement.querySelector<HTMLInputElement>('.ngx-dt-timer-input')!;

            typeInto(hourCell, '3');
            dispatchKeyboardEvent(hourCell, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(fields(2018, JAN, 31, 16, 0, 0));
        });
    });

    describe('hour input', () => {
        function createHourInput(value: number, hour12Timer: boolean): NgxHourInput {
            const fixture = TestBed.createComponent(NgxHourInput);
            fixture.componentRef.setInput('hour12Timer', hour12Timer);
            fixture.componentRef.setInput('value', value);
            fixture.detectChanges();
            return fixture.componentInstance;
        }

        it('should take a typed hour as it is in the 24-hour mode', () => {
            const hourInput = createHourInput(15, false);

            hourInput.setValueViaInput(5);

            expect(hourInput.value()).toBe(5);
        });

        it('should take a typed hour as an hour of the 12-hour clock in the hour12Timer mode', () => {
            const afternoon = createHourInput(15, true);
            afternoon.setValueViaInput(5);
            expect(afternoon.value()).toBe(17);

            const morning = createHourInput(9, true);
            morning.setValueViaInput(12);
            expect(morning.value()).toBe(0);
        });

        it('should step a typed hour in the PM of the value in the hour12Timer mode', () => {
            const fixture = TestBed.createComponent(NgxHourInput);
            fixture.componentRef.setInput('hour12Timer', true);
            fixture.componentRef.setInput('value', 19);
            fixture.detectChanges();
            const hourCell = fixture.nativeElement.querySelector('.ngx-dt-timer-input');

            typeInto(hourCell, '3');
            dispatchKeyboardEvent(hourCell, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(fixture.componentInstance.value()).toBe(16);
        });

        it('should disable the typed text, the arrows, the wheel and the AM/PM button when disabled', () => {
            const fixture = TestBed.createComponent(NgxHourInput);
            fixture.componentRef.setInput('hour12Timer', true);
            fixture.componentRef.setInput('value', 9);
            fixture.componentRef.setInput('disabled', true);
            fixture.detectChanges();
            const element: HTMLElement = fixture.nativeElement;
            const hourCell = element.querySelector<HTMLInputElement>('.ngx-dt-timer-input')!;

            expect(hourCell.disabled).toBe(true);
            for (const button of element.querySelectorAll('button')) {
                expect(button.disabled).toBe(true);
            }

            hourCell.dispatchEvent(
                new WheelEvent('wheel', { deltaY: -100, cancelable: true, bubbles: true }),
            );
            fixture.detectChanges();

            expect(fixture.componentInstance.value()).toBe(9);
        });

        it('should take the clock of the locale without a date adapter', () => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({
                providers: [{ provide: NGX_DATE_TIME_LOCALE, useValue: 'ru-RU' }],
            });
            const russian = TestBed.createComponent(NgxHourInput);
            russian.componentRef.setInput('value', 15);
            russian.detectChanges();

            expect(
                russian.nativeElement.querySelector('button.ngx-dt-timer-hour12-box'),
            ).toBeNull();
            expect(russian.nativeElement.querySelector('.ngx-dt-timer-input').value).toBe('15');

            TestBed.resetTestingModule();
            TestBed.configureTestingModule({
                providers: [{ provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' }],
            });
            const american = TestBed.createComponent(NgxHourInput);
            american.componentRef.setInput('value', 15);
            american.detectChanges();

            expect(
                american.nativeElement.querySelector('button.ngx-dt-timer-hour12-box'),
            ).not.toBeNull();
            expect(american.nativeElement.querySelector('.ngx-dt-timer-input').value).toBe('03');
        });

        it('should go from the max to the min and back with the arrows', () => {
            const hourInput = createHourInput(23, false);

            hourInput.setValue(24);
            expect(hourInput.value()).toBe(0);

            hourInput.setValue(-1);
            expect(hourInput.value()).toBe(23);
        });

        it('should be empty for an empty form control in the hour12Timer mode', () => {
            const fixture = TestBed.createComponent(HourInputWithControl);
            fixture.detectChanges();
            const element: HTMLElement = fixture.nativeElement;
            const hourCell = element.querySelector<HTMLInputElement>('.ngx-dt-timer-input')!;
            const { control } = fixture.componentInstance;

            expect(hourCell.value).toBe('');

            element.querySelector<HTMLButtonElement>('button.ngx-dt-timer-hour12-box')!.click();
            fixture.detectChanges();

            // There is no hour to move to the other half of the day
            expect(control.value).toBeNull();
            expect(control.dirty).toBe(false);

            control.setValue(15);
            fixture.detectChanges();
            expect(hourCell.value).toBe('03');

            control.reset();
            fixture.detectChanges();
            expect(hourCell.value).toBe('');
        });

        it('should follow the changes of the labels', () => {
            const fixture = TestBed.createComponent(NgxHourInput);
            fixture.componentRef.setInput('hour12Timer', true);
            fixture.componentRef.setInput('value', 9);
            fixture.detectChanges();

            const toggleBtn = fixture.nativeElement.querySelector('button.ngx-dt-timer-hour12-box');
            expect(toggleBtn.textContent.trim()).toBe('AM');

            const intl = TestBed.inject(NgxDateTimeIntl);
            intl.labels.update(labels => ({ ...labels, hour12AMLabel: 'a.m.' }));
            fixture.detectChanges();

            expect(toggleBtn.textContent.trim()).toBe('a.m.');
        });
    });
});

/**
 * An adapter with a clock that skips an hour, as when the summer time starts, in any time zone of the machine:
 * it has no 02:00–02:59 on March 8, 2026. Its dates are the dates and times on that clock.
 */
@Injectable()
class SkippingClockAdapter extends IntlDateTimeAdapter<NgxDateTimeFields> {
    /** Where a skipped time goes: an hour forward, as the native Date moves it, or an hour back */
    shift = 1;

    toFields(date: NgxDateTimeFields): NgxDateTimeFields {
        return date;
    }

    fromFields(date: NgxDateTimeFields): NgxDateTimeFields {
        const skipped =
            date.year === 2026 && date.month === 2 && date.date === 8 && date.hours === 2;
        return skipped ? { ...date, hours: 2 + this.shift } : date;
    }

    now(): NgxDateTimeFields {
        return fields(2026, 2, 8, 12);
    }

    deserialize(value: unknown): NgxDateTimeFields | null {
        return typeof value === 'object' ? (value as NgxDateTimeFields | null) : null;
    }
}

@Component({
    template: '<ngx-date-time-inline [formControl]="control" />',
    imports: [ReactiveFormsModule, NgxDateTimeInline],
})
class InlineOnSkippingClock {
    readonly control = new FormControl<NgxDateTimeFields | null>(fields(2026, 2, 7, 2, 30));
}

describe('NgxTimer on a clock that skips an hour', () => {
    let fixture: ComponentFixture<StandardTimer>;
    let testComponent: StandardTimer;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [StandardTimer],
            providers: [
                { provide: DateTimeAdapter, useClass: SkippingClockAdapter },
                { provide: NGX_DATE_TIME_FORMATS, useValue: NGX_INTL_FORMATS },
            ],
        });
    });

    function start(moment: NgxDateTimeFields, shift: number): void {
        (TestBed.inject(DateTimeAdapter) as SkippingClockAdapter).shift = shift;
        fixture = TestBed.createComponent(StandardTimer);
        testComponent = fixture.componentInstance;
        testComponent.minDateTime.set(null);
        testComponent.maxDateTime.set(null);
        testComponent.pickerMoment.set(moment);
        fixture.detectChanges();
    }

    /** Clicks an arrow: the hour up and down, then the minute up and down */
    function clickArrow(index: number): void {
        fixture.nativeElement.querySelectorAll('button.ngx-dt-control-arrow-button')[index].click();
        fixture.detectChanges();
    }

    it('should show the time that the adapter has for a day picked at a skipped time', () => {
        const picker = TestBed.createComponent(InlineOnSkippingClock);
        picker.detectChanges();

        picker.nativeElement.querySelector('[aria-label="March 8, 2026"]').click();
        picker.detectChanges();

        // 02:30 of March 7 is 03:30 on March 8: the timer shows the time of the value
        expect(picker.componentInstance.control.value).toEqual(fields(2026, 2, 8, 3, 30));
        expect(picker.nativeElement.querySelector('.ngx-dt-timer-input').value).toBe('03');
    });

    // The adapter may move a skipped time forward or back: a step goes over it both ways
    for (const shift of [1, -1]) {
        describe(
            shift > 0 ? 'with a skipped time moved forward' : 'with a skipped time moved back',
            () => {
                it('should step the hour up over the skipped hour', () => {
                    start(fields(2026, 2, 8, 1, 30), shift);

                    clickArrow(0);

                    expect(testComponent.pickerMoment()).toEqual(fields(2026, 2, 8, 3, 30));
                });

                it('should step the hour down over the skipped hour', () => {
                    start(fields(2026, 2, 8, 3, 15), shift);

                    clickArrow(1);

                    expect(testComponent.pickerMoment()).toEqual(fields(2026, 2, 8, 1, 15));
                });

                it('should step the minute up over the skipped hour', () => {
                    start(fields(2026, 2, 8, 1, 59), shift);

                    clickArrow(2);

                    expect(testComponent.pickerMoment()).toEqual(fields(2026, 2, 8, 3, 0));
                });

                it('should step the minute down over the skipped hour', () => {
                    start(fields(2026, 2, 8, 3, 0), shift);

                    clickArrow(3);

                    expect(testComponent.pickerMoment()).toEqual(fields(2026, 2, 8, 1, 59));
                });

                it('should give a typed hour that the clock skips as the adapter has it', () => {
                    start(fields(2026, 2, 8, 5, 15), shift);
                    const hourBox: HTMLInputElement =
                        fixture.nativeElement.querySelector('.ngx-dt-timer-input');

                    typeInto(hourBox, '2');
                    dispatchFakeEvent(hourBox, 'focusout');
                    fixture.detectChanges();

                    expect(testComponent.pickerMoment()).toEqual(fields(2026, 2, 8, 2 + shift, 15));
                });
            },
        );
    }
});

describe('NgxTimer with the adapter of the ISO 8601 strings', () => {
    let fixture: ComponentFixture<StandardTimer>;
    let testComponent: StandardTimer;
    let minuteCell: HTMLInputElement;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [StandardTimer],
            providers: [provideNgxIsoStringAdapter(undefined, { kind: 'time' })],
        });
        fixture = TestBed.createComponent(StandardTimer);
        testComponent = fixture.componentInstance;
        // A time has the date of today
        testComponent.minDateTime.set(null);
        testComponent.maxDateTime.set(null);
        testComponent.pickerMoment.set(fields(2018, JAN, 31, 10, 30));
        fixture.detectChanges();
        minuteCell = fixture.nativeElement.querySelectorAll('.ngx-dt-timer-input')[1];
    });

    // The adapter takes no time that the clock does not have: 10:60 is no time for it
    it('should carry a step up from a typed 59 over to the next hour', () => {
        typeInto(minuteCell, '59');
        dispatchKeyboardEvent(minuteCell, 'keydown', 'ArrowUp');
        fixture.detectChanges();

        expect(testComponent.pickerMoment()).toMatchObject({ hours: 11, minutes: 0 });
    });

    it('should carry a step down from a typed 0 over to the previous hour', () => {
        typeInto(minuteCell, '0');
        dispatchKeyboardEvent(minuteCell, 'keydown', 'ArrowDown');
        fixture.detectChanges();

        expect(testComponent.pickerMoment()).toMatchObject({ hours: 9, minutes: 59 });
    });
});

@Component({
    template: '<ngx-hour-input [formControl]="control" [hour12Timer]="true" />',
    imports: [ReactiveFormsModule, NgxHourInput],
})
class HourInputWithControl {
    readonly control = new FormControl<number | null>(null);
}

@Component({
    template: `
        <ngx-date-time-timer
            [hour12Timer]="hour12Timer()"
            [showSecondsTimer]="showSecondsTimer()"
            [pickerMoment]="pickerMoment()"
            [stepHour]="stepHour()"
            [stepMinute]="stepMinute()"
            [stepSecond]="stepSecond()"
            [minDateTime]="minDateTime()"
            [maxDateTime]="maxDateTime()"
            [wrapTimer]="wrapTimer()"
            (selectedChange)="handleSelectedChange($event)"
        />
    `,
    imports: [NGX_DATE_TIME_IMPORTS],
})
class StandardTimer {
    readonly stepHour = signal(1);
    readonly stepMinute = signal(1);
    readonly stepSecond = signal(1);
    readonly hour12Timer = signal<boolean | null>(false);
    readonly showSecondsTimer = signal(false);
    readonly pickerMoment = signal(fields(2018, JAN, 31, 12, 30, 30));
    readonly minDateTime = signal<NgxDateTimeFields | null>(fields(2018, JAN, 29, 12, 30, 30));
    readonly maxDateTime = signal<NgxDateTimeFields | null>(fields(2018, FEB, 1, 12, 30, 30));
    readonly wrapTimer = signal(false);

    handleSelectedChange(val: NgxDateTimeFields) {
        this.pickerMoment.set(val);
    }
}
