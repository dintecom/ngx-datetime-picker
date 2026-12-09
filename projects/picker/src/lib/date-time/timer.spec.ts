import { Component, DebugElement, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { dispatchFakeEvent, dispatchKeyboardEvent, FEB, JAN, OWL_DATE_TIME_IMPORTS } from '../../test-helpers';
import { provideOwlNativeDateTime } from './adapter/provide-native-date-time';
import { OwlDateTimeIntl } from './date-time-intl';
import { DateTimeAdapter, OWL_DATE_TIME_LOCALE } from './adapter/date-time-adapter';
import { OwlHourInput } from './hour-input';
import { OwlTimer } from './timer';


/** Types the text into the box of the timer, as the user does */
function typeInto(input: HTMLInputElement, text: string): void {
    dispatchFakeEvent(input, 'focusin');
    input.value = text;
    dispatchFakeEvent(input, 'input');
}

describe('OwlTimer', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [StandardTimer],
            providers: [provideOwlNativeDateTime()]
        });
    });

    describe('standard timer', () => {
        let fixture: ComponentFixture<StandardTimer>;
        let testComponent: StandardTimer;
        let timerDebugElement: DebugElement;
        let timerElement: HTMLElement;
        let timerInstance: OwlTimer<Date>;

        beforeEach(() => {
            fixture = TestBed.createComponent(StandardTimer);
            fixture.detectChanges();

            timerDebugElement = fixture.debugElement.query(
                By.directive(OwlTimer)
            );
            timerElement = timerDebugElement.nativeElement;
            testComponent = fixture.componentInstance;
            timerInstance = timerDebugElement.componentInstance;
        });

        it('should have two timer boxes if showSecondsTimer set to false', () => {
            const timerBoxes = timerElement.querySelectorAll(
                'owl-date-time-timer-box'
            );
            expect(timerInstance.showSecondsTimer()).toBeFalsy();
            expect(timerBoxes.length).toBe(2);
        });

        it('should have three timer boxes if showSecondsTimer set to true', () => {
            testComponent.showSecondsTimer.set(true);
            fixture.detectChanges();

            const timerBoxes = timerElement.querySelectorAll(
                'owl-date-time-timer-box'
            );
            expect(timerInstance.showSecondsTimer()).toBeTruthy();
            expect(timerBoxes.length).toBe(3);
        });

        it('should NOT have the hour12 toggle button if hour12Timer set to false', () => {
            const toggleBtn = timerElement.querySelector(
                'button.owl-dt-timer-hour12-box'
            );
            expect(timerInstance.hour12Timer()).toBeFalsy();
            expect(toggleBtn).toBeFalsy();
        });

        it('should have the hour12 toggle button if hour12Timer set to true', () => {
            testComponent.hour12Timer.set(true);
            fixture.detectChanges();

            const toggleBtn = timerElement.querySelector(
                'button.owl-dt-timer-hour12-box'
            );
            expect(timerInstance.hour12Timer()).toBeTruthy();
            expect(toggleBtn).toBeTruthy();
        });

        it('should follow the changes of the labels', () => {
            testComponent.hour12Timer.set(true);
            fixture.detectChanges();

            const intl = TestBed.inject(OwlDateTimeIntl);
            intl.labels.update(labels => ({ ...labels, hour12PMLabel: 'p.m.', upHourLabel: 'Plus an hour' }));
            fixture.detectChanges();

            // The picker moment is 12:30, in the afternoon
            const toggleBtn = timerElement.querySelector('button.owl-dt-timer-hour12-box');
            expect(toggleBtn!.textContent.trim()).toBe('p.m.');
            const upHourBtn = timerElement.querySelector('owl-date-time-timer-box .owl-dt-control-arrow-button');
            expect(upHourBtn!.getAttribute('aria-label')).toBe('Plus an hour');
        });

        it('should step the hour with the mouse wheel over its box', () => {
            const hourInput = timerElement.querySelector('.owl-dt-timer-input');

            const wheelUp = new WheelEvent('wheel', { deltaY: -100, cancelable: true });
            hourInput!.dispatchEvent(wheelUp);
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2018, JAN, 31, 13, 30, 30));
            // The page does not scroll
            expect(wheelUp.defaultPrevented).toBe(true);

            hourInput!.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, cancelable: true }));
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2018, JAN, 31, 12, 30, 30));
        });

        it('should dispatch an event when a timer arrow button clicked', async () => {
            vi.spyOn(testComponent, 'handleSelectedChange');
            expect(testComponent.handleSelectedChange).not.toHaveBeenCalled();

            testComponent.showSecondsTimer.set(true);
            fixture.detectChanges();

            const arrowBtns = timerElement.querySelectorAll<HTMLButtonElement>(
                'button.owl-dt-control-arrow-button'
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
                'button.owl-dt-timer-hour12-box'
            );

            toggleBtn!.click();
            fixture.detectChanges();
            await fixture.whenStable();

            expect(testComponent.handleSelectedChange).toHaveBeenCalledTimes(1);
        });

        it('should add or minus stepHour hours when hour arrow button clicked', async () => {
            expect(timerInstance.stepHour()).toBe(1);

            const arrowBtns = timerElement.querySelectorAll<HTMLButtonElement>(
                'button.owl-dt-control-arrow-button'
            );
            expect(arrowBtns.length).toBe(4);

            arrowBtns[0].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(
                new Date(2018, JAN, 31, 13, 30, 30)
            );

            arrowBtns[1].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(
                new Date(2018, JAN, 31, 12, 30, 30)
            );

            testComponent.stepHour.set(2);
            fixture.detectChanges();
            expect(timerInstance.stepHour()).toBe(2);

            arrowBtns[0].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(
                new Date(2018, JAN, 31, 14, 30, 30)
            );

            arrowBtns[1].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(
                new Date(2018, JAN, 31, 12, 30, 30)
            );
        });

        it('should add or minus stepMinute minutes when minute arrow button clicked', async () => {
            expect(timerInstance.stepMinute()).toBe(1);

            const arrowBtns = timerElement.querySelectorAll<HTMLButtonElement>(
                'button.owl-dt-control-arrow-button'
            );
            expect(arrowBtns.length).toBe(4);

            arrowBtns[2].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(
                new Date(2018, JAN, 31, 12, 31, 30)
            );

            arrowBtns[3].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(
                new Date(2018, JAN, 31, 12, 30, 30)
            );

            testComponent.stepMinute.set(2);
            fixture.detectChanges();
            expect(timerInstance.stepMinute()).toBe(2);

            arrowBtns[2].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(
                new Date(2018, JAN, 31, 12, 32, 30)
            );

            arrowBtns[3].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(
                new Date(2018, JAN, 31, 12, 30, 30)
            );
        });

        it('should add or minus stepSecond seconds when second arrow button clicked', async () => {
            expect(timerInstance.stepSecond()).toBe(1);

            testComponent.showSecondsTimer.set(true);
            fixture.detectChanges();
            const arrowBtns = timerElement.querySelectorAll<HTMLButtonElement>(
                'button.owl-dt-control-arrow-button'
            );
            expect(arrowBtns.length).toBe(6);

            arrowBtns[4].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(
                new Date(2018, JAN, 31, 12, 30, 31)
            );

            arrowBtns[5].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(
                new Date(2018, JAN, 31, 12, 30, 30)
            );

            testComponent.stepSecond.set(2);
            fixture.detectChanges();
            expect(timerInstance.stepSecond()).toBe(2);

            arrowBtns[4].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(
                new Date(2018, JAN, 31, 12, 30, 32)
            );

            arrowBtns[5].click();
            fixture.detectChanges();
            await fixture.whenStable();
            expect(testComponent.pickerMoment()).toEqual(
                new Date(2018, JAN, 31, 12, 30, 30)
            );
        });

        it('should toggle between PM and AM when hour12 toggle button clicked', async () => {
            testComponent.hour12Timer.set(true);
            fixture.detectChanges();

            const toggleBtn = timerElement.querySelector<HTMLButtonElement>(
                'button.owl-dt-timer-hour12-box'
            );
            expect(toggleBtn!.innerHTML).toContain('PM');

            toggleBtn!.click();
            fixture.detectChanges();
            await fixture.whenStable();

            expect(toggleBtn!.innerHTML).toContain('AM');
            expect(testComponent.pickerMoment()).toEqual(
                new Date(2018, JAN, 31, 0, 30, 30)
            );
        });

        describe('around a change of the clock', () => {
            // The clocks of America go forward at 02:00 on March 8, 2026 and back at 02:00 on November 1
            const HAS_US_DST = new Date(2026, 2, 8, 2, 30).getHours() !== 2;
            const HOUR = 3_600_000;

            function clickArrow(index: number): void {
                timerElement.querySelectorAll<HTMLButtonElement>('button.owl-dt-control-arrow-button')[index].click();
                fixture.detectChanges();
            }

            function start(moment: Date): void {
                testComponent.minDateTime.set(null);
                testComponent.maxDateTime.set(null);
                testComponent.pickerMoment.set(moment);
                fixture.detectChanges();
            }

            it.skipIf(!HAS_US_DST)('should step the hour down over the hour that the clock skips', () => {
                const moment = new Date(2026, 2, 8, 3, 15);
                start(moment);

                clickArrow(1);

                expect(testComponent.pickerMoment().getTime()).toBe(moment.getTime() - HOUR);
                expect(testComponent.pickerMoment().getHours()).toBe(1);
            });

            it.skipIf(!HAS_US_DST)('should step the minute down over the hour that the clock skips', () => {
                start(new Date(2026, 2, 8, 3, 0));

                clickArrow(3);

                expect(testComponent.pickerMoment()).toEqual(new Date(2026, 2, 8, 1, 59));
            });

            it.skipIf(!HAS_US_DST)('should step the hour up to the hour that the clock repeats', () => {
                const moment = new Date(2026, 10, 1, 1, 30);
                start(moment);

                clickArrow(0);

                // 01:30 again, an hour later
                expect(testComponent.pickerMoment().getTime()).toBe(moment.getTime() + HOUR);
                expect(testComponent.pickerMoment().getHours()).toBe(1);
            });
        });

        describe('with wrapTimer at the min and the max', () => {
            beforeEach(() => {
                testComponent.wrapTimer.set(true);
                testComponent.minDateTime.set(new Date(2018, JAN, 31, 0, 0));
            });

            it('should enable the hour up that wraps to the start of the day', () => {
                testComponent.maxDateTime.set(new Date(2018, JAN, 31, 23, 30));
                testComponent.pickerMoment.set(new Date(2018, JAN, 31, 23, 0));
                fixture.detectChanges();
                const hourUp = timerElement.querySelectorAll<HTMLButtonElement>('button.owl-dt-control-arrow-button')[0];

                expect(hourUp.disabled).toBe(false);
                hourUp.click();
                fixture.detectChanges();
                expect(testComponent.pickerMoment()).toEqual(new Date(2018, JAN, 31, 0, 0));
            });

            it('should disable the minute down that wraps past the max', () => {
                testComponent.maxDateTime.set(new Date(2018, JAN, 31, 11, 30));
                testComponent.pickerMoment.set(new Date(2018, JAN, 31, 11, 0));
                fixture.detectChanges();
                const minuteDown = timerElement.querySelectorAll<HTMLButtonElement>('button.owl-dt-control-arrow-button')[3];

                expect(minuteDown.disabled).toBe(true);
            });
        });

        it('should disable all down arrow button if pickerMoment equals to minDateTime', () => {
            testComponent.showSecondsTimer.set(true);
            fixture.detectChanges();
            const arrowBtns = timerElement.querySelectorAll<HTMLButtonElement>(
                'button.owl-dt-control-arrow-button'
            );
            expect(arrowBtns.length).toBe(6);

            testComponent.pickerMoment.set(new Date(testComponent.minDateTime()!));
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
                'button.owl-dt-control-arrow-button'
            );
            expect(arrowBtns.length).toBe(6);

            testComponent.pickerMoment.set(new Date(testComponent.maxDateTime()!));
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
            const timeCells = timerElement.querySelectorAll<HTMLInputElement>('.owl-dt-timer-input');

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
            const [hourCell, minuteCell] = timerElement.querySelectorAll<HTMLInputElement>('.owl-dt-timer-input');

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

        it('should take the AM/PM labels of the locale unless they are given', () => {
            testComponent.hour12Timer.set(true);
            fixture.detectChanges();
            const meridiem = () => timerElement.querySelector('button.owl-dt-timer-hour12-box')!.textContent.trim();
            expect(meridiem()).toBe('PM');

            TestBed.inject(DateTimeAdapter).setLocale('ar-EG');
            fixture.detectChanges();
            expect(meridiem()).toBe('م');

            TestBed.inject(OwlDateTimeIntl).labels.update(labels => ({ ...labels, hour12PMLabel: 'p.m.' }));
            fixture.detectChanges();
            expect(meridiem()).toBe('p.m.');
        });

        it('should take the clock of the locale when hour12Timer is null', () => {
            testComponent.hour12Timer.set(null);
            fixture.detectChanges();
            const hourCell = timerElement.querySelector<HTMLInputElement>('.owl-dt-timer-input')!;

            // 12:30 of en-US
            expect(timerElement.querySelector('button.owl-dt-timer-hour12-box')).not.toBeNull();
            testComponent.pickerMoment.set(new Date(2018, JAN, 31, 15, 30, 30));
            fixture.detectChanges();
            expect(hourCell.value).toBe('03');

            TestBed.inject(DateTimeAdapter).setLocale('ru-RU');
            fixture.detectChanges();

            expect(timerElement.querySelector('button.owl-dt-timer-hour12-box')).toBeNull();
            expect(hourCell.value).toBe('15');
        });

        it('should show and take the digits of the locale', () => {
            TestBed.inject(DateTimeAdapter).setLocale('ar-EG');
            testComponent.pickerMoment.set(new Date(2018, JAN, 31, 7, 5));
            fixture.detectChanges();
            const [hourCell, minuteCell] = timerElement.querySelectorAll<HTMLInputElement>('.owl-dt-timer-input');

            expect(hourCell.value).toBe('٠٧');
            expect(minuteCell.value).toBe('٠٥');

            // The digits of the locale and the Latin ones
            typeInto(minuteCell, '٤٥');
            dispatchFakeEvent(minuteCell, 'focusout');
            fixture.detectChanges();
            expect(testComponent.pickerMoment().getMinutes()).toBe(45);

            typeInto(minuteCell, '20');
            dispatchFakeEvent(minuteCell, 'focusout');
            fixture.detectChanges();
            expect(testComponent.pickerMoment().getMinutes()).toBe(20);
        });

        it('should step a typed hour in the PM of the value in the hour12Timer mode', () => {
            testComponent.hour12Timer.set(true);
            testComponent.pickerMoment.set(new Date(2018, JAN, 31, 19, 0, 0));
            fixture.detectChanges();
            const hourCell = timerElement.querySelector<HTMLInputElement>('.owl-dt-timer-input')!;

            typeInto(hourCell, '3');
            dispatchKeyboardEvent(hourCell, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(testComponent.pickerMoment()).toEqual(new Date(2018, JAN, 31, 16, 0, 0));
        });
    });

    describe('hour input', () => {
        function createHourInput(value: number, hour12Timer: boolean): OwlHourInput {
            const fixture = TestBed.createComponent(OwlHourInput);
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
            const fixture = TestBed.createComponent(OwlHourInput);
            fixture.componentRef.setInput('hour12Timer', true);
            fixture.componentRef.setInput('value', 19);
            fixture.detectChanges();
            const hourCell = fixture.nativeElement.querySelector('.owl-dt-timer-input');

            typeInto(hourCell, '3');
            dispatchKeyboardEvent(hourCell, 'keydown', 'ArrowUp');
            fixture.detectChanges();

            expect(fixture.componentInstance.value()).toBe(16);
        });

        it('should disable the typed text, the arrows, the wheel and the AM/PM button when disabled', () => {
            const fixture = TestBed.createComponent(OwlHourInput);
            fixture.componentRef.setInput('hour12Timer', true);
            fixture.componentRef.setInput('value', 9);
            fixture.componentRef.setInput('disabled', true);
            fixture.detectChanges();
            const element: HTMLElement = fixture.nativeElement;
            const hourCell = element.querySelector<HTMLInputElement>('.owl-dt-timer-input')!;

            expect(hourCell.disabled).toBe(true);
            for (const button of element.querySelectorAll('button')) {
                expect(button.disabled).toBe(true);
            }

            hourCell.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, cancelable: true }));
            fixture.detectChanges();

            expect(fixture.componentInstance.value()).toBe(9);
        });

        it('should take the clock of the locale without a date adapter', () => {
            TestBed.resetTestingModule();
            TestBed.configureTestingModule({ providers: [{ provide: OWL_DATE_TIME_LOCALE, useValue: 'ru-RU' }] });
            const russian = TestBed.createComponent(OwlHourInput);
            russian.componentRef.setInput('value', 15);
            russian.detectChanges();

            expect(russian.nativeElement.querySelector('button.owl-dt-timer-hour12-box')).toBeNull();
            expect(russian.nativeElement.querySelector('.owl-dt-timer-input').value).toBe('15');

            TestBed.resetTestingModule();
            TestBed.configureTestingModule({ providers: [{ provide: OWL_DATE_TIME_LOCALE, useValue: 'en-US' }] });
            const american = TestBed.createComponent(OwlHourInput);
            american.componentRef.setInput('value', 15);
            american.detectChanges();

            expect(american.nativeElement.querySelector('button.owl-dt-timer-hour12-box')).not.toBeNull();
            expect(american.nativeElement.querySelector('.owl-dt-timer-input').value).toBe('03');
        });

        it('should go from the max to the min and back with the arrows', () => {
            const hourInput = createHourInput(23, false);

            hourInput.setValue(24);
            expect(hourInput.value()).toBe(0);

            hourInput.setValue(-1);
            expect(hourInput.value()).toBe(23);
        });

        it('should follow the changes of the labels', () => {
            const fixture = TestBed.createComponent(OwlHourInput);
            fixture.componentRef.setInput('hour12Timer', true);
            fixture.componentRef.setInput('value', 9);
            fixture.detectChanges();

            const toggleBtn = fixture.nativeElement.querySelector('button.owl-dt-timer-hour12-box');
            expect(toggleBtn.textContent.trim()).toBe('AM');

            const intl = TestBed.inject(OwlDateTimeIntl);
            intl.labels.update(labels => ({ ...labels, hour12AMLabel: 'a.m.' }));
            fixture.detectChanges();

            expect(toggleBtn.textContent.trim()).toBe('a.m.');
        });
    });
});

@Component({
    template: `
        <owl-date-time-timer
                [hour12Timer]="hour12Timer()"
                [showSecondsTimer]="showSecondsTimer()"
                [pickerMoment]="pickerMoment()"
                [stepHour]="stepHour()"
                [stepMinute]="stepMinute()"
                [stepSecond]="stepSecond()"
                [minDateTime]="minDateTime()"
                [maxDateTime]="maxDateTime()"
                [wrapTimer]="wrapTimer()"
                (selectedChange)="handleSelectedChange($event)" />
    `,
    imports: [OWL_DATE_TIME_IMPORTS]
})
class StandardTimer {
    readonly stepHour = signal(1);
    readonly stepMinute = signal(1);
    readonly stepSecond = signal(1);
    readonly hour12Timer = signal<boolean | null>(false);
    readonly showSecondsTimer = signal(false);
    readonly pickerMoment = signal(new Date(2018, JAN, 31, 12, 30, 30));
    readonly minDateTime = signal<Date | null>(new Date(2018, JAN, 29, 12, 30, 30));
    readonly maxDateTime = signal<Date | null>(new Date(2018, FEB, 1, 12, 30, 30));
    readonly wrapTimer = signal(false);

    handleSelectedChange(val: Date) {
        this.pickerMoment.set(val);
    }
}
