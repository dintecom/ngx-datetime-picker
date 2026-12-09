import { OwlDateTime } from './date-time';
import { OwlDateTimeIntl } from './date-time-intl';
import { ComponentFixture, inject, TestBed } from '@angular/core/testing';
import {
    Component,
    FactoryProvider,
    Provider,
    Type,
    ValueProvider,
    viewChild,
    signal
} from '@angular/core';
import { OwlDateTimeInput } from './date-time-input';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { OverlayContainer } from '@angular/cdk/overlay';
import { provideOwlNativeDateTime } from './adapter/provide-native-date-time';
import {
    createKeyboardEvent,
    DEC,
    dispatchEvent,
    dispatchFakeEvent,
    dispatchKeyboardEvent,
    dispatchMouseEvent,
    FEB,
    JAN,
    JUL,
    JUN,
    mockAnimations,
    nextEmission,
    OWL_DATE_TIME_IMPORTS
} from '../../test-helpers';
import { By } from '@angular/platform-browser';
import { OwlDateTimeContainer } from './date-time-container';
import { OwlDateTimeTrigger } from './date-time-trigger';
import { DateView, DateViewType, PickerMode, PickerType, SelectMode } from './date-time-base';

describe('OwlDateTime', () => {
    const SUPPORTS_INTL = typeof Intl !== 'undefined';

    // Creates a test component fixture.
    function createComponent<C>(
        component: Type<C>,
        adapterProviders: Provider[] = [],
        providers: (FactoryProvider | ValueProvider)[] = [],
        entryComponents: Type<unknown>[] = [],
        animationsEnabled = false
    ): ComponentFixture<C> {
        TestBed.configureTestingModule({
            imports: [component, ...entryComponents],
            providers: [...adapterProviders, ...providers],
            animationsEnabled
        });

        TestBed.compileComponents();

        return TestBed.createComponent(component);
    }

    afterEach(inject([OverlayContainer], (container: OverlayContainer) => {
        container.ngOnDestroy();
    }));

    describe('with provideOwlNativeDateTime', () => {
        describe('standard DateTimePicker', () => {
            let fixture: ComponentFixture<StandardDateTimePicker>;
            let testComponent: StandardDateTimePicker;
            let containerElement: HTMLElement;

            beforeEach(async () => {
                fixture = createComponent(StandardDateTimePicker, [
                    provideOwlNativeDateTime()
                ]);
                fixture.detectChanges();
                testComponent = fixture.componentInstance;
            });

            afterEach(async () => {
                testComponent.dateTimePicker().close();
                fixture.detectChanges();
                await fixture.whenStable();
            });

            it('should initialize with correct value shown in input', () => {
                if (SUPPORTS_INTL) {
                    expect(
                        fixture.nativeElement.querySelector('input').value
                    ).toBe('1/1/2020, 12:00 AM');
                }
            });

            it('should open popup when pickerMode is "popup"', () => {
                expect(
                    document.querySelector('.cdk-overlay-pane.owl-dt-popup')
                ).toBeNull();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                expect(
                    document.querySelector('.cdk-overlay-pane.owl-dt-popup')
                ).not.toBeNull();
            });

            it('should open dialog when pickerMode is "dialog"', () => {
                testComponent.pickerMode.set('dialog');
                fixture.detectChanges();

                expect(
                    document.querySelector(
                        '.owl-dt-dialog cdk-dialog-container'
                    )
                ).toBeNull();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                expect(
                    document.querySelector(
                        '.owl-dt-dialog cdk-dialog-container'
                    )
                ).not.toBeNull();
            });

            it('should open dateTimePicker if opened input is set to true', async () => {
                testComponent.opened.set(true);
                fixture.detectChanges();
                await fixture.whenStable();

                expect(
                    document.querySelector('.owl-dt-container')
                ).not.toBeNull();

                testComponent.opened.set(false);
                fixture.detectChanges();
                await fixture.whenStable();

                expect(document.querySelector('.owl-dt-container')).toBeNull();
            });

            it('should NOT open dateTimePicker if it is disabled', () => {
                testComponent.disabled.set(true);
                fixture.detectChanges();

                expect(document.querySelector('.cdk-overlay-pane')).toBeNull();
                expect(
                    document.querySelector('owl-date-time-container')
                ).toBeNull();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                expect(document.querySelector('.cdk-overlay-pane')).toBeNull();
                expect(
                    document.querySelector('owl-date-time-container')
                ).toBeNull();
            });

            it('disabled dateTimePicker input should open the picker panel if dateTimePicker is enabled', () => {
                testComponent.disabled.set(false);
                testComponent.dateTimePickerInput().setDisabledState(true);
                fixture.detectChanges();

                expect(document.querySelector('.cdk-overlay-pane')).toBeNull();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                expect(
                    document.querySelector('.cdk-overlay-pane')
                ).not.toBeNull();
            });

            it('should close popup when fn close is called', async () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();

                const popup = document.querySelector('.cdk-overlay-pane');
                expect(popup).not.toBeNull();
                expect(
                    parseInt(getComputedStyle(popup!).height, 10)
                ).not.toBe(0);

                testComponent.dateTimePicker().close();
                fixture.detectChanges();
                await fixture.whenStable();

                expect(popup!.querySelector('owl-date-time-container')).toBeNull();
                expect(testComponent.dateTimePicker().isOpen()).toBe(false);
            });

            it('should follow the changes of the labels', async () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();

                const intl = TestBed.inject(OwlDateTimeIntl);
                intl.labels.update(labels => ({ ...labels, cancelBtnLabel: 'Annuler', setBtnLabel: 'Valider' }));
                fixture.detectChanges();

                const buttons = Array.from(
                    document.querySelectorAll('.cdk-overlay-pane .owl-dt-container-control-button')
                ).map(button => button.textContent.trim());
                expect(buttons).toEqual(['Annuler', 'Valider']);
            });

            it('should close the popup when pressing ESCAPE', async () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();

                expect(testComponent.dateTimePicker().isOpen()).toBe(
                    true
                );

                dispatchKeyboardEvent(document.body, 'keydown', 'Escape');
                fixture.detectChanges();
                await fixture.whenStable();

                expect(testComponent.dateTimePicker().isOpen()).toBe(
                    false
                );
            });

            it('should close dialog when fn close is called', async () => {
                testComponent.pickerMode.set('dialog');
                fixture.detectChanges();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();

                expect(
                    document.querySelector('cdk-dialog-container')
                ).not.toBeNull();

                testComponent.dateTimePicker().close();
                fixture.detectChanges();
                await fixture.whenStable();

                expect(
                    document.querySelector('cdk-dialog-container')
                ).toBeNull();
            });

            it('should close popup panel when cancel button clicked', async () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();
                expect(testComponent.dateTimePicker().isOpen()).toBe(
                    true
                );

                const containerDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                containerElement = containerDebugElement.nativeElement;

                const btns = containerElement.querySelectorAll(
                    '.owl-dt-container-control-button'
                );
                dispatchMouseEvent(btns[0], 'click'); // 'Cancel' button
                fixture.detectChanges();
                await fixture.whenStable();

                expect(testComponent.dateTimePicker().isOpen()).toBe(
                    false
                );
            });

            it('should close popup panel and not update input value when cancel button clicked', async () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();
                expect(testComponent.dateTimePicker().isOpen()).toBe(
                    true
                );

                const containerDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                containerElement = containerDebugElement.nativeElement;

                const monthCell = containerElement.querySelector(
                    '[aria-label="January 2, 2020"]'
                );
                (monthCell as HTMLElement).click();
                fixture.detectChanges();

                const btns = containerElement.querySelectorAll(
                    '.owl-dt-container-control-button'
                );
                dispatchMouseEvent(btns[0], 'click'); // 'Cancel' button
                fixture.detectChanges();
                await fixture.whenStable();

                expect(testComponent.dateTimePicker().isOpen()).toBe(
                    false
                );
                expect(testComponent.dateTimePickerInput().currentValue()).toEqual(
                    new Date(2020, JAN, 1)
                ); // not update to clicked value
            });

            it('should update input value to pickerMoment value and close popup panel when set button clicked', async () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();
                expect(testComponent.dateTimePicker().isOpen()).toBe(
                    true
                );

                const containerDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                containerElement = containerDebugElement.nativeElement;
                expect(
                    containerDebugElement.componentInstance.pickerMoment()
                ).toEqual(new Date(2020, JAN, 1));

                const btns = containerElement.querySelectorAll(
                    '.owl-dt-container-control-button'
                );
                dispatchMouseEvent(btns[1], 'click'); // 'Set' button
                fixture.detectChanges();
                await fixture.whenStable();

                expect(testComponent.dateTimePicker().isOpen()).toBe(
                    false
                );
                expect(testComponent.dateTimePickerInput().currentValue()).toEqual(
                    new Date(2020, JAN, 1)
                );
            });

            it('should update input value to clicked date value and close popup panel when set button clicked', async () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();
                expect(testComponent.dateTimePicker().isOpen()).toBe(
                    true
                );

                const containerDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                containerElement = containerDebugElement.nativeElement;
                expect(
                    containerDebugElement.componentInstance.pickerMoment()
                ).toEqual(new Date(2020, JAN, 1));

                const monthCell = containerElement.querySelector(
                    '[aria-label="January 2, 2020"]'
                );
                (monthCell as HTMLElement).click();
                fixture.detectChanges();

                const btns = containerElement.querySelectorAll(
                    '.owl-dt-container-control-button'
                );
                dispatchMouseEvent(btns[1], 'click'); // 'Set' button
                fixture.detectChanges();
                await fixture.whenStable();

                expect(testComponent.dateTimePicker().isOpen()).toBe(
                    false
                );
                expect(testComponent.dateTimePickerInput().currentValue()).toEqual(
                    new Date(2020, JAN, 2)
                );
            });

            it('should set startAt fallback to input value', () => {
                expect(testComponent.dateTimePicker().startDate()).toEqual(
                    new Date(2020, JAN, 1)
                );
            });

            it('input should aria-owns owl-date-time-container after opened in popup mode', async () => {
                const inputEl = fixture.debugElement.query(By.css('input'))
                    .nativeElement;
                expect(inputEl.getAttribute('aria-owns')).toBeNull();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                const ownedElementId = inputEl.getAttribute('aria-owns');
                expect(ownedElementId).not.toBeNull();

                const ownedElement = document.getElementById(ownedElementId);
                expect(ownedElement).not.toBeNull();
                expect((ownedElement as Element).tagName.toLowerCase()).toBe(
                    'owl-date-time-container'
                );
            });

            it('input should aria-owns owl-date-time-container after opened in dialog mode', async () => {
                testComponent.pickerMode.set('dialog');
                fixture.detectChanges();

                const inputEl = fixture.debugElement.query(By.css('input'))
                    .nativeElement;
                expect(inputEl.getAttribute('aria-owns')).toBeNull();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                const ownedElementId = inputEl.getAttribute('aria-owns');
                expect(ownedElementId).not.toBeNull();

                const ownedElement = document.getElementById(ownedElementId);
                expect(ownedElement).not.toBeNull();
                expect((ownedElement as Element).tagName.toLowerCase()).toBe(
                    'owl-date-time-container'
                );
            });

            it('should close the picker popup panel using ALT + UP_ARROW', async () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();

                expect(testComponent.dateTimePicker().isOpen()).toBe(true);

                const event = createKeyboardEvent('keydown', 'ArrowUp', undefined, { altKey: true });

                dispatchEvent(document.body, event);
                fixture.detectChanges();
                await fixture.whenStable();

                expect(testComponent.dateTimePicker().isOpen()).toBe(false);
            });

            describe('with only calendar', () => {
                beforeEach(() => {
                    testComponent.pickerType.set('calendar');
                    fixture.detectChanges();
                });

                it('should initialize with correct value shown in input', () => {
                    if (SUPPORTS_INTL) {
                        expect(
                            fixture.nativeElement.querySelector('input').value
                        ).toBe('1/1/2020');
                    }
                });

                it('should NOT have any container control button', async () => {
                    testComponent.dateTimePicker().open();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    expect(testComponent.dateTimePicker().isOpen()).toBe(
                        true
                    );

                    const containerDebugElement = fixture.debugElement.query(
                        By.directive(OwlDateTimeContainer)
                    );
                    containerElement = containerDebugElement.nativeElement;
                    const btns = containerElement.querySelectorAll(
                        '.owl-dt-container-control-button'
                    );

                    expect(btns.length).toBe(0);
                });

                it('should update input value to clicked date value and close popup panel when date cell is clicked', async () => {
                    testComponent.dateTimePicker().open();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    expect(testComponent.dateTimePicker().isOpen()).toBe(
                        true
                    );

                    const containerDebugElement = fixture.debugElement.query(
                        By.directive(OwlDateTimeContainer)
                    );
                    containerElement = containerDebugElement.nativeElement;
                    expect(
                        containerDebugElement.componentInstance.pickerMoment()
                    ).toEqual(new Date(2020, JAN, 1));

                    const dateCell = containerElement.querySelector(
                        '[aria-label="January 2, 2020"]'
                    );
                    dispatchMouseEvent(dateCell, 'click');
                    fixture.detectChanges();
                    await fixture.whenStable();

                    expect(testComponent.dateTimePicker().isOpen()).toBe(
                        false
                    );
                    expect(testComponent.dateTimePickerInput().currentValue()).toEqual(
                        new Date(2020, JAN, 2)
                    );
                });

                it('should update input value to clicked date value and close popup panel when date cell is clicked via pressing enter',
                    async () => {
                        testComponent.dateTimePicker().open();
                        fixture.detectChanges();
                        await fixture.whenStable();
                        expect(testComponent.dateTimePicker().isOpen()).toBe(
                            true
                        );

                        const containerDebugElement = fixture.debugElement.query(
                            By.directive(OwlDateTimeContainer)
                        );
                        containerElement = containerDebugElement.nativeElement;
                        expect(
                            containerDebugElement.componentInstance.pickerMoment()
                        ).toEqual(new Date(2020, JAN, 1));

                        const calendarBodyEl = containerElement.querySelector(
                            '.owl-dt-calendar-body'
                        );

                        dispatchKeyboardEvent(
                            calendarBodyEl,
                            'keydown',
                            'ArrowRight'
                        );
                        fixture.detectChanges();
                        await fixture.whenStable();
                        dispatchKeyboardEvent(calendarBodyEl, 'keydown', 'Enter');
                        fixture.detectChanges();
                        await fixture.whenStable();

                        expect(testComponent.dateTimePicker().isOpen()).toBe(
                            false
                        );
                        expect(testComponent.dateTimePickerInput().currentValue()).toEqual(
                            new Date(2020, JAN, 2)
                        );
                    });

                it('should close popup panel when click on the selected date', async () => {
                    testComponent.dateTimePicker().open();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    expect(testComponent.dateTimePicker().isOpen()).toBe(
                        true
                    );

                    const containerDebugElement = fixture.debugElement.query(
                        By.directive(OwlDateTimeContainer)
                    );
                    containerElement = containerDebugElement.nativeElement;
                    expect(
                        containerDebugElement.componentInstance.pickerMoment()
                    ).toEqual(new Date(2020, JAN, 1));
                    expect(testComponent.dateTimePicker().selected()).toEqual(
                        new Date(2020, JAN, 1)
                    );

                    const dateCell = containerElement.querySelector(
                        '[aria-label="January 1, 2020"]'
                    );
                    dispatchMouseEvent(dateCell, 'click');
                    fixture.detectChanges();
                    await fixture.whenStable();

                    expect(testComponent.dateTimePicker().isOpen()).toBe(
                        false
                    );
                    expect(testComponent.dateTimePickerInput().currentValue()).toEqual(
                        new Date(2020, JAN, 1)
                    );
                });
            });

            describe('with only timer', () => {
                beforeEach(() => {
                    testComponent.pickerType.set('timer');
                    fixture.detectChanges();
                });

                it('should initialize with correct value shown in input', () => {
                    if (SUPPORTS_INTL) {
                        expect(
                            fixture.nativeElement.querySelector('input').value
                        ).toBe('12:00 AM');
                    }
                });

                it('should have container control buttons', async () => {
                    testComponent.dateTimePicker().open();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    expect(testComponent.dateTimePicker().isOpen()).toBe(
                        true
                    );

                    const containerDebugElement = fixture.debugElement.query(
                        By.directive(OwlDateTimeContainer)
                    );
                    containerElement = containerDebugElement.nativeElement;
                    const btns = containerElement.querySelectorAll(
                        '.owl-dt-container-control-button'
                    );

                    expect(btns.length).toBe(2);
                });
            });
        });

        describe('range DateTimePicker', () => {
            let fixture: ComponentFixture<RangeDateTimePicker>;
            let testComponent: RangeDateTimePicker;
            let containerElement: HTMLElement;

            beforeEach(async () => {
                fixture = createComponent(RangeDateTimePicker, [
                    provideOwlNativeDateTime()
                ]);
                fixture.detectChanges();
                testComponent = fixture.componentInstance;
            });

            afterEach(async () => {
                testComponent.dateTimePicker().close();
                fixture.detectChanges();
                await fixture.whenStable();
            });

            it('should initialize with correct value shown in input', () => {
                if (SUPPORTS_INTL) {
                    expect(
                        fixture.nativeElement.querySelector('input').value
                    ).toBe('1/1/2020, 12:00 AM - 2/1/2020, 12:00 AM');
                }
            });

            it('should have default activeSelectedIndex value as 0', () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                const containerDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                expect(
                    containerDebugElement.componentInstance.activeSelectedIndex()
                ).toBe(0);
            });

            it('clicking the dateCell should set the rangeFrom value when both rangeFrom and rangeTo had NO value', async () => {
                testComponent.dates.set([]);
                fixture.detectChanges();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();

                expect(testComponent.dateTimePicker().selecteds().length).toBe(0);

                const containerDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                containerElement = containerDebugElement.nativeElement;

                const dateCell = containerElement.querySelector(
                    '[aria-label="January 2, 2020"]'
                );
                dispatchMouseEvent(dateCell, 'click');
                fixture.detectChanges();
                await fixture.whenStable();

                expect(
                    containerDebugElement.componentInstance.activeSelectedIndex()
                ).toBe(0);
                expect(testComponent.dateTimePicker().selecteds().length).toBe(2);
                expect(testComponent.dateTimePicker().selecteds()[0]).toEqual(
                    new Date(2020, JAN, 2)
                );
                expect(testComponent.dateTimePicker().selecteds()[1]).toBe(null);
            });

            it('clicking the dateCell should set the rangeFrom value when both rangeFrom and rangeTo already had value', async () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();

                expect(testComponent.dateTimePicker().selecteds().length).toBe(2);

                const containerDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                containerElement = containerDebugElement.nativeElement;

                const dateCell = containerElement.querySelector(
                    '[aria-label="January 2, 2020"]'
                );
                dispatchMouseEvent(dateCell, 'click');
                fixture.detectChanges();
                await fixture.whenStable();

                expect(
                    containerDebugElement.componentInstance.activeSelectedIndex()
                ).toBe(0);
                expect(testComponent.dateTimePicker().selecteds().length).toBe(2);
                expect(testComponent.dateTimePicker().selecteds()[0]).toEqual(
                    new Date(2020, JAN, 2)
                );
                expect(testComponent.dateTimePicker().selecteds()[1]).toBe(null);
            });

            it('clicking the dateCell should set the rangeFrom value when dateCell value is before the old rangeFrom value',
                async () => {
                    testComponent.dates.set([new Date(2020, JAN, 2), null]);
                    fixture.detectChanges();

                    testComponent.dateTimePicker().open();
                    fixture.detectChanges();
                    await fixture.whenStable();

                    expect(testComponent.dateTimePicker().selecteds().length).toBe(2);

                    const containerDebugElement = fixture.debugElement.query(
                        By.directive(OwlDateTimeContainer)
                    );
                    containerElement = containerDebugElement.nativeElement;

                    const dateCell = containerElement.querySelector(
                        '[aria-label="January 1, 2020"]'
                    );
                    dispatchMouseEvent(dateCell, 'click');
                    fixture.detectChanges();
                    await fixture.whenStable();

                    expect(
                        containerDebugElement.componentInstance.activeSelectedIndex()
                    ).toBe(0);
                    expect(testComponent.dateTimePicker().selecteds().length).toBe(2);
                    expect(testComponent.dateTimePicker().selecteds()[0]).toEqual(
                        new Date(2020, JAN, 1)
                    );
                    expect(testComponent.dateTimePicker().selecteds()[1]).toBe(null);
                });

            it('clicking the dateCell should set the rangeTo value when rangeFrom already had value', async () => {
                testComponent.dates.set([new Date(2020, JAN, 2), null]);
                fixture.detectChanges();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();

                expect(testComponent.dateTimePicker().selecteds().length).toBe(2);

                const containerDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                containerElement = containerDebugElement.nativeElement;

                const dateCell = containerElement.querySelector(
                    '[aria-label="January 3, 2020"]'
                );
                dispatchMouseEvent(dateCell, 'click');
                fixture.detectChanges();
                await fixture.whenStable();

                expect(
                    containerDebugElement.componentInstance.activeSelectedIndex()
                ).toBe(1);
                expect(testComponent.dateTimePicker().selecteds().length).toBe(2);
                expect(testComponent.dateTimePicker().selecteds()[0]).toEqual(
                    new Date(2020, JAN, 2)
                );
                expect(testComponent.dateTimePicker().selecteds()[1]).toEqual(
                    new Date(2020, JAN, 3)
                );
            });

            it('if startAt value is set, the start time value should be shown in the rangeTo calendar start time', async () => {
                testComponent.startAt.set(new Date('1/19/2020, 09:33 AM'));
                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();

                const containerDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                containerElement = containerDebugElement.nativeElement;
                const timeCells = containerElement.querySelectorAll<HTMLInputElement>('.owl-dt-timer-input');

                expect(timeCells[0].value).toEqual('09');
                expect(timeCells[1].value).toEqual('33');
            });

            it('if endAt value is set, the end time value should be shown in the rangeTo calendar end time', async () => {
                testComponent.dates.set([new Date(2020, JAN, 2), null]);
                testComponent.endAt.set(new Date('1/19/2020, 10:55 PM'));
                fixture.detectChanges();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();

                const containerDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                containerElement = containerDebugElement.nativeElement;
                const dateCell = containerElement.querySelector(
                    '[aria-label="January 20, 2020"]'
                );
                dispatchMouseEvent(dateCell, 'click');
                fixture.detectChanges();
                await fixture.whenStable();

                const timeCells = containerElement.querySelectorAll<HTMLInputElement>('.owl-dt-timer-input');
                const meridiem = containerElement.querySelector('.owl-dt-timer-hour12-box');

                // The 12-hour clock of en-US
                expect(timeCells[0].value).toEqual('10');
                expect(timeCells[1].value).toEqual('55');
                expect(meridiem!.textContent.trim()).toBe('PM');
            });

            it('auto select previous time if dates is selected', async () => {
                testComponent.dates.set([new Date('1/19/2020, 09:33 AM'), new Date('1/22/2020, 10:44 PM')]);
                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                const containerDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                containerElement = containerDebugElement.nativeElement;
                const dateCell = containerElement.querySelector(
                    '[aria-label="January 20, 2020"]'
                );
                dispatchMouseEvent(dateCell, 'click');
                fixture.detectChanges();
                await fixture.whenStable();

                const timeInput = containerElement.querySelectorAll<HTMLInputElement>('.owl-dt-timer-input');

                expect(timeInput[0].value).toEqual('09');
                expect(timeInput[1].value).toEqual('33');

            });

            it('should have the container info row', () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                const containerDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                containerElement = containerDebugElement.nativeElement;

                const infoRow = containerElement.querySelector(
                    '.owl-dt-container-info'
                );

                expect(infoRow).toBeTruthy();
            });

            it('should set the activeSelectedIndex via clicking the info row radio', async () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                const containerDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                containerElement = containerDebugElement.nativeElement;

                const radioBtns = containerElement.querySelectorAll(
                    '.owl-dt-container-range'
                );

                for (let i = 0; i < radioBtns.length; i++) {
                    dispatchMouseEvent(radioBtns[i], 'click');
                    fixture.detectChanges();
                    await fixture.whenStable();

                    expect(
                        containerDebugElement.componentInstance
                            .activeSelectedIndex()
                    ).toBe(i);
                }
            });

            describe('with only calendar', () => {
                beforeEach(() => {
                    testComponent.pickerType.set('calendar');
                    fixture.detectChanges();
                });

                it('should initialize with correct value shown in input', () => {
                    if (SUPPORTS_INTL) {
                        expect(
                            fixture.nativeElement.querySelector('input').value
                        ).toBe('1/1/2020 - 2/1/2020');
                    }
                });

                it('should NOT close the dateTimePicker popup panel when only the rangeFrom value is selected', async () => {
                    testComponent.dates.set([]);
                    fixture.detectChanges();

                    testComponent.dateTimePicker().open();
                    fixture.detectChanges();
                    await fixture.whenStable();

                    expect(testComponent.dateTimePicker().selecteds().length).toBe(
                        0
                    );

                    const containerDebugElement = fixture.debugElement.query(
                        By.directive(OwlDateTimeContainer)
                    );
                    containerElement = containerDebugElement.nativeElement;

                    const dateCell = containerElement.querySelector(
                        '[aria-label="January 2, 2020"]'
                    );
                    dispatchMouseEvent(dateCell, 'click');
                    fixture.detectChanges();
                    await fixture.whenStable();

                    expect(testComponent.dateTimePicker().isOpen()).toBe(
                        true
                    );
                });

                it('should close the dateTimePicker popup panel when both the rangeFrom and the rangeTo value are selected',
                    async () => {
                        testComponent.dates.set([]);
                        fixture.detectChanges();

                        testComponent.dateTimePicker().open();
                        fixture.detectChanges();
                        await fixture.whenStable();

                        expect(testComponent.dateTimePicker().selecteds().length).toBe(
                            0
                        );

                        const containerDebugElement = fixture.debugElement.query(
                            By.directive(OwlDateTimeContainer)
                        );
                        containerElement = containerDebugElement.nativeElement;

                        let dateCell = containerElement.querySelector(
                            '[aria-label="January 2, 2020"]'
                        );
                        dispatchMouseEvent(dateCell, 'click');
                        fixture.detectChanges();
                        await fixture.whenStable();

                        dateCell = containerElement.querySelector(
                            '[aria-label="January 3, 2020"]'
                        );
                        dispatchMouseEvent(dateCell, 'click');
                        fixture.detectChanges();
                        await fixture.whenStable();

                        expect(testComponent.dateTimePicker().selecteds().length).toBe(
                            2
                        );
                        expect(testComponent.dateTimePicker().isOpen()).toBe(
                            false
                        );
                    });
            });
        });

        describe('DateTimePicker with too many inputs', () => {
            it('should throw when multiple inputs registered', async () => {
                const fixture = createComponent(MultiInputDateTimePicker, [
                    provideOwlNativeDateTime()
                ]);
                expect(() => fixture.detectChanges()).toThrow();
            });
        });

        describe('DateTimePicker with no input', () => {
            let fixture: ComponentFixture<NoInputDateTimePicker>;
            let testComponent: NoInputDateTimePicker;

            beforeEach(async () => {
                fixture = createComponent(NoInputDateTimePicker, [
                    provideOwlNativeDateTime()
                ]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(async () => {
                testComponent.dateTimePicker().close();
                fixture.detectChanges();
            });

            it('should NOT throw when accessing disabled property', () => {
                expect(
                    () => testComponent.dateTimePicker().isDisabled()
                ).not.toThrow();
            });

            it('should throw when opened with no registered inputs', async () => {
                expect(() => testComponent.dateTimePicker().open()).toThrow();
            });
        });

        describe('DateTimePicker with startAt', () => {
            let fixture: ComponentFixture<DateTimePickerWithStartAt>;
            let testComponent: DateTimePickerWithStartAt;

            beforeEach(async () => {
                fixture = createComponent(DateTimePickerWithStartAt, [
                    provideOwlNativeDateTime()
                ]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(async () => {
                testComponent.dateTimePicker().close();
                fixture.detectChanges();
            });

            it('should override input value by explicit startAt', () => {
                expect(testComponent.dateTimePicker().startDate()).toEqual(
                    new Date(2010, JAN, 1)
                );
            });
        });

        describe('DateTimePicker with startView', () => {
            let fixture: ComponentFixture<DateTimePickerWithStartView>;
            let testComponent: DateTimePickerWithStartView;
            let containerDebugElement;
            let containerElement;

            beforeEach(() => {
                fixture = createComponent(DateTimePickerWithStartView, [
                    provideOwlNativeDateTime()
                ]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(() => {
                testComponent.dateTimePicker().close();
                fixture.detectChanges();
            });

            describe('set to year', () => {
                beforeEach(() => {
                    testComponent.startView.set(DateView.YEAR);
                    fixture.detectChanges();
                });

                it('should start at the year view', () => {
                    testComponent.dateTimePicker().open();
                    fixture.detectChanges();

                    containerDebugElement = fixture.debugElement.query(
                        By.directive(OwlDateTimeContainer)
                    );
                    containerElement = containerDebugElement.nativeElement;
                    const yearTable = containerElement.querySelector(
                        'table.owl-dt-calendar-year-table'
                    );
                    expect(yearTable).toBeTruthy();
                });

                it('should fire monthSelected when user selects calendar month in year view', async () => {
                    expect(
                        testComponent.onMonthSelection
                    ).not.toHaveBeenCalled();

                    testComponent.dateTimePicker().open();
                    fixture.detectChanges();

                    containerDebugElement = fixture.debugElement.query(
                        By.directive(OwlDateTimeContainer)
                    );
                    containerElement = containerDebugElement.nativeElement;
                    const cells = containerElement.querySelectorAll(
                        '.owl-dt-calendar-cell'
                    );

                    dispatchMouseEvent(cells[0], 'click');
                    fixture.detectChanges();
                    await fixture.whenStable();

                    expect(testComponent.onMonthSelection).toHaveBeenCalled();
                });
            });

            describe('set to multi-years', () => {
                beforeEach(() => {
                    testComponent.startView.set(DateView.MULTI_YEARS);
                    fixture.detectChanges();
                });

                it('should start at the multi-years view', () => {
                    testComponent.dateTimePicker().open();
                    fixture.detectChanges();

                    containerDebugElement = fixture.debugElement.query(
                        By.directive(OwlDateTimeContainer)
                    );
                    containerElement = containerDebugElement.nativeElement;
                    const multiYearTable = containerElement.querySelector(
                        'table.owl-dt-calendar-multi-year-table'
                    );
                    expect(multiYearTable).toBeTruthy();
                });

                it('should fire yearSelected when user selects calendar year in multi-years view', async () => {
                    expect(
                        testComponent.onYearSelection
                    ).not.toHaveBeenCalled();

                    testComponent.dateTimePicker().open();
                    fixture.detectChanges();

                    containerDebugElement = fixture.debugElement.query(
                        By.directive(OwlDateTimeContainer)
                    );
                    containerElement = containerDebugElement.nativeElement;
                    const cells = containerElement.querySelectorAll(
                        '.owl-dt-calendar-cell'
                    );

                    dispatchMouseEvent(cells[0], 'click');
                    fixture.detectChanges();
                    await fixture.whenStable();

                    expect(testComponent.onYearSelection).toHaveBeenCalled();
                });
            });
        });

        describe('DateTimePicker with NgModel', () => {
            let fixture: ComponentFixture<DateTimePickerWithNgModel>;
            let testComponent: DateTimePickerWithNgModel;

            beforeEach(async () => {
                fixture = createComponent(DateTimePickerWithNgModel, [
                    provideOwlNativeDateTime()
                ]);
                fixture.detectChanges();
                fixture.whenStable().then(() => {
                    fixture.detectChanges();

                    testComponent = fixture.componentInstance;
                });
            });

            afterEach(async () => {
                testComponent.dateTimePicker().close();
                fixture.detectChanges();
                await fixture.whenStable();
            });

            it('should update dateTimePicker when model changes', async () => {
                expect(testComponent.dateTimePickerInput().currentValue()).toBeNull();
                expect(testComponent.dateTimePicker().selected()).toBeNull();

                const selected = new Date(2017, JAN, 1);
                testComponent.moment.set(selected);
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(testComponent.dateTimePickerInput().currentValue()).toEqual(
                    selected
                );
                expect(testComponent.dateTimePicker().selected()).toEqual(selected);
            });

            it('should update model when date is selected', async () => {
                expect(testComponent.moment()).toBeNull();
                expect(testComponent.dateTimePickerInput().currentValue()).toBeNull();

                const selected = new Date(2017, JAN, 1);
                testComponent.dateTimePicker().select(selected);
                fixture.detectChanges();
                await fixture.whenStable();
                testComponent.dateTimePicker().confirmSelect();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(testComponent.moment()).toEqual(selected);
                expect(testComponent.dateTimePickerInput().currentValue()).toEqual(
                    selected
                );
            });

            it('should mark input dirty after input event', () => {
                const inputEl = fixture.debugElement.query(By.css('input'))
                    .nativeElement;

                expect(inputEl.classList).toContain('ng-pristine');

                inputEl.value = '2001-01-01';
                dispatchFakeEvent(inputEl, 'input');
                fixture.detectChanges();

                expect(inputEl.classList).toContain('ng-dirty');
            });

            it('should mark input dirty after date selected', async () => {
                const inputEl = fixture.debugElement.query(By.css('input'))
                    .nativeElement;

                expect(inputEl.classList).toContain('ng-pristine');

                testComponent.dateTimePicker().select(new Date(2017, JAN, 1));
                fixture.detectChanges();
                await fixture.whenStable();
                testComponent.dateTimePicker().confirmSelect();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(inputEl.classList).toContain('ng-dirty');
            });

            it('should not mark dirty after model change', async () => {
                const inputEl = fixture.debugElement.query(By.css('input'))
                    .nativeElement;

                expect(inputEl.classList).toContain('ng-pristine');

                testComponent.moment.set(new Date(2017, JAN, 1));
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(inputEl.classList).toContain('ng-pristine');
            });

            it('should mark input touched on blur', () => {
                const inputEl = fixture.debugElement.query(By.css('input'))
                    .nativeElement;

                expect(inputEl.classList).toContain('ng-untouched');

                dispatchFakeEvent(inputEl, 'focus');
                fixture.detectChanges();

                expect(inputEl.classList).toContain('ng-untouched');

                dispatchFakeEvent(inputEl, 'blur');
                fixture.detectChanges();

                expect(inputEl.classList).toContain('ng-touched');
            });

            it('should not reformat invalid dates on blur', () => {
                const inputEl = fixture.debugElement.query(By.css('input'))
                    .nativeElement;

                inputEl.value = 'very-valid-date';
                dispatchFakeEvent(inputEl, 'input');
                fixture.detectChanges();

                dispatchFakeEvent(inputEl, 'blur');
                fixture.detectChanges();

                expect(inputEl.value).toBe('very-valid-date');
            });

            it('should mark input touched on calendar selection', async () => {
                const inputEl = fixture.debugElement.query(By.css('input'))
                    .nativeElement;

                expect(inputEl.classList).toContain('ng-untouched');

                testComponent.dateTimePicker().select(new Date(2017, JAN, 1));
                fixture.detectChanges();
                await fixture.whenStable();
                testComponent.dateTimePicker().confirmSelect();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(inputEl.classList).toContain('ng-touched');
            });

            describe('with range mode', () => {
                beforeEach(() => {
                    testComponent.selectMode.set('range');
                    fixture.detectChanges();
                    expect(testComponent.dateTimePicker().selectMode()).toBe(
                        'range'
                    );
                });

                it('should update dateTimePicker when model changes', async () => {
                    expect(
                        testComponent.dateTimePickerInput().currentValues().length
                    ).toBe(0);
                    expect(testComponent.dateTimePicker().selecteds().length).toBe(
                        0
                    );

                    const from = new Date(2017, JAN, 1);
                    const to = new Date(2017, JAN, 3);
                    testComponent.moment.set([from, to]);
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    expect(
                        testComponent.dateTimePickerInput().currentValues().length
                    ).toBe(2);
                    expect(testComponent.dateTimePickerInput().currentValues()[0]).toEqual(
                        from
                    );
                    expect(testComponent.dateTimePickerInput().currentValues()[1]).toEqual(
                        to
                    );
                    expect(testComponent.dateTimePicker().selecteds().length).toBe(
                        2
                    );
                    expect(testComponent.dateTimePicker().selecteds()[0]).toEqual(
                        from
                    );
                    expect(testComponent.dateTimePicker().selecteds()[1]).toEqual(
                        to
                    );
                });

                it('should update model when date is selected', async () => {
                    expect(testComponent.moment()).toBeNull();
                    expect(
                        testComponent.dateTimePickerInput().currentValues().length
                    ).toBe(0);

                    const from = new Date(2017, JAN, 1);
                    const to = new Date(2017, JAN, 3);
                    testComponent.dateTimePicker().select([from, to]);
                    fixture.detectChanges();
                    await fixture.whenStable();
                    testComponent.dateTimePicker().confirmSelect();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    expect((testComponent.moment() as Date[])[0]).toEqual(from);
                    expect((testComponent.moment() as Date[])[1]).toEqual(to);
                    expect(
                        testComponent.dateTimePickerInput().currentValues().length
                    ).toBe(2);
                    expect(testComponent.dateTimePickerInput().currentValues()[0]).toEqual(
                        from
                    );
                    expect(testComponent.dateTimePickerInput().currentValues()[1]).toEqual(
                        to
                    );
                });
            });

            describe('with rangeFrom mode', () => {
                beforeEach(() => {
                    testComponent.selectMode.set('rangeFrom');
                    fixture.detectChanges();
                    expect(testComponent.dateTimePicker().selectMode()).toBe(
                        'rangeFrom'
                    );
                });

                it('should update dateTimePicker when model changes', async () => {
                    expect(
                        testComponent.dateTimePickerInput().currentValues().length
                    ).toBe(0);
                    expect(testComponent.dateTimePicker().selecteds().length).toBe(
                        0
                    );

                    const from = new Date(2017, JAN, 1);
                    testComponent.moment.set([from]);
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    expect(testComponent.dateTimePickerInput().currentValues()[0]).toEqual(
                        from
                    );
                    expect(
                        testComponent.dateTimePickerInput().currentValues()[1]
                    ).toBeFalsy();
                    expect(testComponent.dateTimePicker().selecteds()[0]).toEqual(
                        from
                    );
                    expect(
                        testComponent.dateTimePicker().selecteds()[1]
                    ).toBeFalsy();
                });

                it('should only update fromValue when date is selected', async () => {
                    const from = new Date(2017, JAN, 1);
                    const to = new Date(2017, JAN, 3);
                    testComponent.moment.set([from, to]);
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    testComponent.dateTimePicker().open();
                    fixture.detectChanges();
                    await fixture.whenStable();

                    const newSelectedFrom = new Date(2017, JAN, 2);
                    const containerDebugElement = fixture.debugElement.query(
                        By.directive(OwlDateTimeContainer)
                    );
                    containerDebugElement.componentInstance.dateSelected(
                        newSelectedFrom
                    );
                    fixture.detectChanges();
                    await fixture.whenStable();
                    testComponent.dateTimePicker().confirmSelect();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    expect(testComponent.dateTimePicker().selecteds()[0]).toEqual(
                        newSelectedFrom
                    );
                    expect(testComponent.dateTimePicker().selecteds()[1]).toEqual(
                        to
                    );
                    expect(testComponent.dateTimePickerInput().currentValues()[0]).toEqual(
                        newSelectedFrom
                    );
                    expect(testComponent.dateTimePickerInput().currentValues()[1]).toEqual(
                        to
                    );
                    expect((testComponent.moment() as Date[])[0]).toEqual(newSelectedFrom);
                    expect((testComponent.moment() as Date[])[1]).toEqual(to);
                });

                it('should update fromValue and set toValue to null when date is selected after toValue', async () => {
                    const from = new Date(2017, JAN, 1);
                    const to = new Date(2017, JAN, 3);
                    testComponent.moment.set([from, to]);
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    testComponent.dateTimePicker().open();
                    fixture.detectChanges();
                    await fixture.whenStable();

                    const newSelectedFrom = new Date(2017, JAN, 4);
                    const containerDebugElement = fixture.debugElement.query(
                        By.directive(OwlDateTimeContainer)
                    );
                    containerDebugElement.componentInstance.dateSelected(
                        newSelectedFrom
                    );
                    fixture.detectChanges();
                    await fixture.whenStable();
                    testComponent.dateTimePicker().confirmSelect();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    expect(testComponent.dateTimePicker().selecteds()[0]).toEqual(
                        newSelectedFrom
                    );
                    expect(
                        testComponent.dateTimePicker().selecteds()[1]
                    ).toBeFalsy();
                    expect(testComponent.dateTimePickerInput().currentValues()[0]).toEqual(
                        newSelectedFrom
                    );
                    expect(
                        testComponent.dateTimePickerInput().currentValues()[1]
                    ).toBeFalsy();
                    expect((testComponent.moment() as Date[])[0]).toEqual(newSelectedFrom);
                    expect((testComponent.moment() as Date[])[1]).toBeFalsy();
                });
            });

            describe('with rangeTo mode', () => {
                beforeEach(() => {
                    testComponent.selectMode.set('rangeTo');
                    fixture.detectChanges();
                    expect(testComponent.dateTimePicker().selectMode()).toBe(
                        'rangeTo'
                    );
                });

                it('should update dateTimePicker when model changes', async () => {
                    expect(
                        testComponent.dateTimePickerInput().currentValues().length
                    ).toBe(0);
                    expect(testComponent.dateTimePicker().selecteds().length).toBe(
                        0
                    );

                    const to = new Date(2017, JAN, 3);
                    testComponent.moment.set([null, to]);
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    expect(
                        testComponent.dateTimePickerInput().currentValues()[0]
                    ).toBeFalsy();
                    expect(testComponent.dateTimePickerInput().currentValues()[1]).toEqual(
                        to
                    );
                    expect(
                        testComponent.dateTimePicker().selecteds()[0]
                    ).toBeFalsy();
                    expect(testComponent.dateTimePicker().selecteds()[1]).toEqual(
                        to
                    );
                });

                it('should only update toValue when date is selected', async () => {
                    const from = new Date(2017, JAN, 1);
                    const to = new Date(2017, JAN, 3);
                    testComponent.moment.set([from, to]);
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    testComponent.dateTimePicker().open();
                    fixture.detectChanges();
                    await fixture.whenStable();

                    const newSelectedTo = new Date(2017, JAN, 4);
                    const containerDebugElement = fixture.debugElement.query(
                        By.directive(OwlDateTimeContainer)
                    );
                    containerDebugElement.componentInstance.dateSelected(
                        newSelectedTo
                    );
                    fixture.detectChanges();
                    await fixture.whenStable();
                    testComponent.dateTimePicker().confirmSelect();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    expect(testComponent.dateTimePicker().selecteds()[0]).toEqual(
                        from
                    );
                    expect(testComponent.dateTimePicker().selecteds()[1]).toEqual(
                        newSelectedTo
                    );
                    expect(testComponent.dateTimePickerInput().currentValues()[0]).toEqual(
                        from
                    );
                    expect(testComponent.dateTimePickerInput().currentValues()[1]).toEqual(
                        newSelectedTo
                    );
                    expect((testComponent.moment() as Date[])[0]).toEqual(from);
                    expect((testComponent.moment() as Date[])[1]).toEqual(newSelectedTo);
                });

                it('should update toValue and set fromValue to null when date is selected before fromValue', async () => {
                    const from = new Date(2017, JAN, 2);
                    const to = new Date(2017, JAN, 3);
                    testComponent.moment.set([from, to]);
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    testComponent.dateTimePicker().open();
                    fixture.detectChanges();
                    await fixture.whenStable();

                    const newSelectedTo = new Date(2017, JAN, 1);
                    const containerDebugElement = fixture.debugElement.query(
                        By.directive(OwlDateTimeContainer)
                    );
                    containerDebugElement.componentInstance.dateSelected(
                        newSelectedTo
                    );
                    fixture.detectChanges();
                    await fixture.whenStable();
                    testComponent.dateTimePicker().confirmSelect();
                    fixture.detectChanges();
                    await fixture.whenStable();
                    fixture.detectChanges();

                    expect(
                        testComponent.dateTimePicker().selecteds()[0]
                    ).toBeFalsy();
                    expect(testComponent.dateTimePicker().selecteds()[1]).toEqual(
                        newSelectedTo
                    );
                    expect(
                        testComponent.dateTimePickerInput().currentValues()[0]
                    ).toBeFalsy();
                    expect(testComponent.dateTimePickerInput().currentValues()[1]).toEqual(
                        newSelectedTo
                    );
                    expect((testComponent.moment() as Date[])[0]).toBeFalsy();
                    expect((testComponent.moment() as Date[])[1]).toEqual(newSelectedTo);
                });
            });
        });

        describe('DateTimePicker with FormControl', () => {
            let fixture: ComponentFixture<DateTimePickerWithFormControl>;
            let testComponent: DateTimePickerWithFormControl;

            beforeEach(async () => {
                fixture = createComponent(DateTimePickerWithFormControl, [
                    provideOwlNativeDateTime()
                ]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(async () => {
                testComponent.dateTimePicker().close();
                fixture.detectChanges();
            });

            it('should update dateTimePicker when formControl changes', () => {
                expect(testComponent.dateTimePickerInput().currentValue()).toBeNull();
                expect(testComponent.dateTimePicker().selected()).toBeNull();

                const selected = new Date(2017, JAN, 1);
                testComponent.formControl.setValue(selected);
                fixture.detectChanges();

                expect(testComponent.dateTimePickerInput().currentValue()).toEqual(
                    selected
                );
                expect(testComponent.dateTimePicker().selected()).toEqual(selected);
            });

            it('should update formControl when date is selected', async () => {
                expect(testComponent.formControl.value).toBeNull();
                expect(testComponent.dateTimePickerInput().currentValue()).toBeNull();

                const selected = new Date(2017, JAN, 1);
                testComponent.dateTimePicker().select(selected);
                fixture.detectChanges();
                await fixture.whenStable();
                testComponent.dateTimePicker().confirmSelect();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(testComponent.formControl.value).toEqual(selected);
                expect(testComponent.dateTimePickerInput().currentValue()).toEqual(
                    selected
                );
            });

            it('should disable input when form control disabled', () => {
                const inputEl = fixture.debugElement.query(By.css('input'))
                    .nativeElement;

                expect(inputEl.disabled).toBe(false);

                testComponent.formControl.disable();
                fixture.detectChanges();

                expect(inputEl.disabled).toBe(true);
            });

            it('should disable toggle when form control disabled', () => {
                expect(testComponent.dateTimePickerToggle().isDisabled()).toBe(false);

                testComponent.formControl.disable();
                fixture.detectChanges();

                expect(testComponent.dateTimePickerToggle().isDisabled()).toBe(true);
            });
        });

        describe('DateTimePicker with a FormControl disabled from the start', () => {
            it('should keep the input that is its own trigger disabled', () => {
                const fixture = createComponent(DateTimePickerWithFormControl, [provideOwlNativeDateTime()]);
                fixture.componentInstance.formControl.disable();
                fixture.detectChanges();

                expect(fixture.debugElement.query(By.css('input')).nativeElement.disabled).toBe(true);
            });
        });

        describe('DateTimePicker with owlDateTimeTrigger', () => {
            let fixture: ComponentFixture<DateTimePickerWithTrigger>;
            let testComponent: DateTimePickerWithTrigger;

            beforeEach(async () => {
                fixture = createComponent(DateTimePickerWithTrigger, [
                    provideOwlNativeDateTime()
                ]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(async () => {
                testComponent.dateTimePicker().close();
                fixture.detectChanges();
                await fixture.whenStable();
            });

            it('should open the picker when trigger clicked', () => {
                expect(
                    document.querySelector('owl-date-time-container')
                ).toBeNull();

                const toggle = fixture.debugElement.query(By.css('button'));
                dispatchMouseEvent(toggle.nativeElement, 'click');
                fixture.detectChanges();

                expect(
                    document.querySelector('owl-date-time-container')
                ).not.toBeNull();
            });

            it('should not open the picker when trigger clicked if dateTimePicker is disabled', () => {
                testComponent.disabled.set(true);
                fixture.detectChanges();
                const toggle = fixture.debugElement.query(By.css('button'))
                    .nativeElement;

                expect(toggle.classList).toContain('owl-dt-trigger-disabled');
                expect(toggle.hasAttribute('disabled')).toBe(true);
                expect(
                    document.querySelector('owl-date-time-container')
                ).toBeNull();

                dispatchMouseEvent(toggle, 'click');
                fixture.detectChanges();

                expect(
                    document.querySelector('owl-date-time-container')
                ).toBeNull();
            });

            it('should not open the picker when trigger clicked if input is disabled', () => {
                expect(testComponent.dateTimePicker().isDisabled()).toBe(false);

                testComponent.dateTimePickerInput().setDisabledState(true);
                fixture.detectChanges();
                const toggle = fixture.debugElement.query(By.css('button'))
                    .nativeElement;

                expect(toggle.classList).toContain('owl-dt-trigger-disabled');
                expect(toggle.hasAttribute('disabled')).toBe(true);
                expect(
                    document.querySelector('owl-date-time-container')
                ).toBeNull();

                dispatchMouseEvent(toggle, 'click');
                fixture.detectChanges();

                expect(
                    document.querySelector('owl-date-time-container')
                ).toBeNull();
            });
        });

        describe('DateTimePicker with a disabled owlDateTimeTrigger', () => {
            let fixture: ComponentFixture<DateTimePickerWithTrigger>;
            let testComponent: DateTimePickerWithTrigger;

            beforeEach(async () => {
                fixture = createComponent(DateTimePickerWithTrigger, [
                    provideOwlNativeDateTime()
                ]);
                fixture.detectChanges();

                testComponent = fixture.componentInstance;
            });

            afterEach(async () => {
                testComponent.dateTimePicker().close();
                fixture.detectChanges();
                await fixture.whenStable();
            });

            it('should not open the enabled picker when the trigger is disabled', () => {
                testComponent.triggerDisabled.set(true);
                fixture.detectChanges();
                const button = fixture.debugElement.query(By.css('button')).nativeElement;
                const span = fixture.debugElement.query(By.css('span')).nativeElement;

                expect(testComponent.dateTimePicker().isDisabled()).toBe(false);
                expect(button.classList).toContain('owl-dt-trigger-disabled');
                expect(button.hasAttribute('disabled')).toBe(true);

                dispatchMouseEvent(button, 'click');
                dispatchMouseEvent(span, 'click');
                fixture.detectChanges();

                expect(document.querySelector('owl-date-time-container')).toBeNull();
            });

            it('should mark a disabled trigger that is not a button with aria-disabled', () => {
                const span = fixture.debugElement.query(By.css('span')).nativeElement;
                expect(span.hasAttribute('aria-disabled')).toBe(false);

                testComponent.triggerDisabled.set(true);
                fixture.detectChanges();

                expect(span.getAttribute('aria-disabled')).toBe('true');
                expect(span.hasAttribute('disabled')).toBe(false);
            });

            it('should follow the picker again when the disabled input of the trigger is unset', () => {
                const button = fixture.debugElement.query(By.css('button')).nativeElement;
                testComponent.triggerDisabled.set(true);
                fixture.detectChanges();
                testComponent.triggerDisabled.set(undefined);
                fixture.detectChanges();

                expect(button.hasAttribute('disabled')).toBe(false);

                dispatchMouseEvent(button, 'click');
                fixture.detectChanges();

                expect(document.querySelector('owl-date-time-container')).not.toBeNull();
            });
        });

        describe('DateTimePicker with min and max validation', () => {
            let fixture: ComponentFixture<
                DateTimePickerWithMinAndMaxValidation
            >;
            let testComponent: DateTimePickerWithMinAndMaxValidation;
            let minMoment: Date;
            let maxMoment: Date;

            beforeEach(async () => {
                fixture = createComponent(
                    DateTimePickerWithMinAndMaxValidation,
                    [provideOwlNativeDateTime()]
                );
                fixture.detectChanges();

                testComponent = fixture.componentInstance;

                minMoment = new Date(2010, JAN, 1, 0, 30, 30);
                maxMoment = new Date(2020, JAN, 1, 23, 30, 30);
                testComponent.min.set(minMoment);
                testComponent.max.set(maxMoment);
                fixture.detectChanges();
            });

            afterEach(async () => {
                testComponent.dateTimePicker().close();
                fixture.detectChanges();
                await fixture.whenStable();
            });

            it('should use min and max dates specified by the input', () => {
                expect(testComponent.dateTimePicker().minDateTime()).toEqual(
                    minMoment
                );
                expect(testComponent.dateTimePicker().maxDateTime()).toEqual(
                    maxMoment
                );
            });

            it('should mark invalid when value is before minMoment', async () => {
                testComponent.date.set(new Date(2009, DEC, 31));
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(
                    fixture.debugElement.query(By.css('input')).nativeElement
                        .classList
                ).toContain('ng-invalid');
            });

            it('should mark invalid when value is after maxMoment', async () => {
                testComponent.date.set(new Date(2020, JAN, 2));
                fixture.detectChanges();
                await fixture.whenStable();

                fixture.detectChanges();

                expect(
                    fixture.debugElement.query(By.css('input')).nativeElement
                        .classList
                ).toContain('ng-invalid');
            });

            it('should not mark invalid when value equals minMoment', async () => {
                testComponent.date.set(new Date(minMoment));
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(
                    fixture.debugElement.query(By.css('input')).nativeElement
                        .classList
                ).not.toContain('ng-invalid');
            });

            it('should not mark invalid when value equals maxMoment', async () => {
                testComponent.date.set(new Date(maxMoment));
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(
                    fixture.debugElement.query(By.css('input')).nativeElement
                        .classList
                ).not.toContain('ng-invalid');
            });

            it('should not mark invalid when value is between minMoment and maxMoment', async () => {
                testComponent.date.set(new Date(2010, JAN, 2));
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(
                    fixture.debugElement.query(By.css('input')).nativeElement
                        .classList
                ).not.toContain('ng-invalid');
            });

            it('should disable all decrease-time buttons when value equals minMoment', async () => {
                testComponent.date.set(new Date(minMoment));
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();
                const calendarDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                const calendarElement = calendarDebugElement.nativeElement;

                const decreaseHourBtn = calendarElement.querySelector(
                    '[aria-label="Minus a hour"]'
                );
                const decreaseMinuteBtn = calendarElement.querySelector(
                    '[aria-label="Minus a minute"]'
                );
                const decreaseSecondBtn = calendarElement.querySelector(
                    '[aria-label="Minus a second"]'
                );
                expect(decreaseHourBtn.hasAttribute('disabled')).toBe(true);
                expect(decreaseMinuteBtn.hasAttribute('disabled')).toBe(true);
                expect(decreaseSecondBtn.hasAttribute('disabled')).toBe(true);
            });

            it('should disable all increase-time buttons when value equals maxMoment', async () => {
                testComponent.date.set(new Date(maxMoment));
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();
                const calendarDebugElement = fixture.debugElement.query(
                    By.directive(OwlDateTimeContainer)
                );
                const calendarElement = calendarDebugElement.nativeElement;

                const increaseHourBtn = calendarElement.querySelector(
                    '[aria-label="Add a hour"]'
                );
                const increaseMinuteBtn = calendarElement.querySelector(
                    '[aria-label="Add a minute"]'
                );
                const increaseSecondBtn = calendarElement.querySelector(
                    '[aria-label="Add a second"]'
                );
                expect(increaseHourBtn.hasAttribute('disabled')).toBe(true);
                expect(increaseMinuteBtn.hasAttribute('disabled')).toBe(true);
                expect(increaseSecondBtn.hasAttribute('disabled')).toBe(true);
            });
        });

        describe('DateTimePicker with filter validation', () => {
            let fixture: ComponentFixture<DateTimePickerWithFilterValidation>;
            let testComponent: DateTimePickerWithFilterValidation;

            beforeEach(async () => {
                fixture = createComponent(DateTimePickerWithFilterValidation, [
                    provideOwlNativeDateTime()
                ]);
                fixture.detectChanges();
                testComponent = fixture.componentInstance;
            });

            afterEach(async () => {
                testComponent.dateTimePicker().close();
                fixture.detectChanges();
                await fixture.whenStable();
            });

            it('should mark input invalid', async () => {
                testComponent.date.set(new Date(2017, JAN, 1));
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(
                    fixture.debugElement.query(By.css('input')).nativeElement
                        .classList
                ).toContain('ng-invalid');

                testComponent.date.set(new Date(2017, JAN, 2));
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(
                    fixture.debugElement.query(By.css('input')).nativeElement
                        .classList
                ).not.toContain('ng-invalid');
            });

            it('should disable filtered calendar cells', async () => {
                testComponent.date.set(new Date(2017, JAN, 3));
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(
                    document.querySelector('owl-date-time-container')
                ).not.toBeNull();

                const cellOne = document.querySelector(
                    '[aria-label="January 1, 2017"]'
                );
                const cellTwo = document.querySelector(
                    '[aria-label="January 2, 2017"]'
                );

                expect(cellOne!.classList).toContain(
                    'owl-dt-calendar-cell-disabled'
                );
                expect(cellTwo!.classList).not.toContain(
                    'owl-dt-calendar-cell-disabled'
                );
            });
        });

        describe('DateTimePicker with change and input events', () => {
            let fixture: ComponentFixture<
                DateTimePickerWithChangeAndInputEvents
            >;
            let testComponent: DateTimePickerWithChangeAndInputEvents;
            let inputEl: HTMLInputElement;

            beforeEach(async () => {
                fixture = createComponent(
                    DateTimePickerWithChangeAndInputEvents,
                    [provideOwlNativeDateTime()]
                );
                fixture.detectChanges();
                testComponent = fixture.componentInstance;
                inputEl = fixture.debugElement.query(By.css('input'))
                    .nativeElement;

            });

            afterEach(async () => {
                testComponent.dateTimePicker().close();
                fixture.detectChanges();
                await fixture.whenStable();
            });

            it('should fire input and dateTimeInput events when user types input', () => {
                expect(testComponent.handleChange).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeChange
                ).not.toHaveBeenCalled();
                expect(testComponent.handleInput).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeInput
                ).not.toHaveBeenCalled();

                inputEl.value = '2001-01-01';
                dispatchFakeEvent(inputEl, 'input');
                fixture.detectChanges();

                expect(testComponent.handleChange).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeChange
                ).not.toHaveBeenCalled();
                expect(testComponent.handleInput).toHaveBeenCalled();
                expect(testComponent.handleDateTimeInput).toHaveBeenCalled();
            });

            it('should fire change and dateTimeChange events when user commits typed input', () => {
                expect(testComponent.handleChange).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeChange
                ).not.toHaveBeenCalled();
                expect(testComponent.handleInput).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeInput
                ).not.toHaveBeenCalled();

                dispatchFakeEvent(inputEl, 'change');
                fixture.detectChanges();

                expect(testComponent.handleChange).toHaveBeenCalled();
                expect(testComponent.handleDateTimeChange).toHaveBeenCalled();
                expect(testComponent.handleInput).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeInput
                ).not.toHaveBeenCalled();
            });

            it('should fire dateTimeChange and dateTimeInput events when user selects calendar date', async () => {
                expect(testComponent.handleChange).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeChange
                ).not.toHaveBeenCalled();
                expect(testComponent.handleInput).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeInput
                ).not.toHaveBeenCalled();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                expect(
                    document.querySelector('owl-date-time-container')
                ).not.toBeNull();

                const cells = document.querySelectorAll(
                    '.owl-dt-calendar-cell'
                );
                dispatchMouseEvent(cells[0], 'click');
                fixture.detectChanges();
                await fixture.whenStable();
                testComponent.dateTimePicker().confirmSelect();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(testComponent.handleChange).not.toHaveBeenCalled();
                expect(testComponent.handleDateTimeChange).toHaveBeenCalled();
                expect(testComponent.handleInput).not.toHaveBeenCalled();
                expect(testComponent.handleDateTimeInput).toHaveBeenCalled();
            });

            it('should fire dateTimeChange and dateTimeInput events when user change hour', async () => {
                expect(testComponent.handleChange).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeChange
                ).not.toHaveBeenCalled();
                expect(testComponent.handleInput).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeInput
                ).not.toHaveBeenCalled();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                expect(
                    document.querySelector('owl-date-time-container')
                ).not.toBeNull();

                const increaseHourBtn = document.querySelector(
                    '[aria-label="Add a hour"]'
                );
                dispatchMouseEvent(increaseHourBtn, 'click');
                fixture.detectChanges();
                await fixture.whenStable();
                testComponent.dateTimePicker().confirmSelect();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                const decreaseHourBtn = document.querySelector(
                    '[aria-label="Minus a hour"]'
                );
                dispatchMouseEvent(decreaseHourBtn, 'click');
                fixture.detectChanges();
                await fixture.whenStable();
                testComponent.dateTimePicker().confirmSelect();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(testComponent.handleChange).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeChange
                ).toHaveBeenCalledTimes(2);
                expect(testComponent.handleInput).not.toHaveBeenCalled();
                expect(testComponent.handleDateTimeInput).toHaveBeenCalledTimes(
                    2
                );
            });

            it('should fire dateTimeChange and dateTimeInput events when user change minute', async () => {
                expect(testComponent.handleChange).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeChange
                ).not.toHaveBeenCalled();
                expect(testComponent.handleInput).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeInput
                ).not.toHaveBeenCalled();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                expect(
                    document.querySelector('owl-date-time-container')
                ).not.toBeNull();

                const increaseMinuteBtn = document.querySelector(
                    '[aria-label="Add a minute"]'
                );
                dispatchMouseEvent(increaseMinuteBtn, 'click');
                fixture.detectChanges();
                await fixture.whenStable();
                testComponent.dateTimePicker().confirmSelect();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                const decreaseMinuteBtn = document.querySelector(
                    '[aria-label="Minus a minute"]'
                );
                dispatchMouseEvent(decreaseMinuteBtn, 'click');
                fixture.detectChanges();
                await fixture.whenStable();
                testComponent.dateTimePicker().confirmSelect();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(testComponent.handleChange).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeChange
                ).toHaveBeenCalledTimes(2);
                expect(testComponent.handleInput).not.toHaveBeenCalled();
                expect(testComponent.handleDateTimeInput).toHaveBeenCalledTimes(
                    2
                );
            });

            it('should fire dateTimeChange and dateTimeInput events when user change second', async () => {
                expect(testComponent.handleChange).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeChange
                ).not.toHaveBeenCalled();
                expect(testComponent.handleInput).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeInput
                ).not.toHaveBeenCalled();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                expect(
                    document.querySelector('owl-date-time-container')
                ).not.toBeNull();

                const increaseSecondBtn = document.querySelector(
                    '[aria-label="Add a second"]'
                );
                dispatchMouseEvent(increaseSecondBtn, 'click');
                fixture.detectChanges();
                await fixture.whenStable();
                testComponent.dateTimePicker().confirmSelect();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                testComponent.dateTimePicker().open();
                fixture.detectChanges();

                const decreaseSecondBtn = document.querySelector(
                    '[aria-label="Minus a second"]'
                );
                dispatchMouseEvent(decreaseSecondBtn, 'click');
                fixture.detectChanges();
                await fixture.whenStable();
                testComponent.dateTimePicker().confirmSelect();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(testComponent.handleChange).not.toHaveBeenCalled();
                expect(
                    testComponent.handleDateTimeChange
                ).toHaveBeenCalledTimes(2);
                expect(testComponent.handleInput).not.toHaveBeenCalled();
                expect(testComponent.handleDateTimeInput).toHaveBeenCalledTimes(
                    2
                );
            });

            it('should NOT fire the dateTimeInput event if the value has not changed', () => {
                expect(
                    testComponent.handleDateTimeInput
                ).not.toHaveBeenCalled();

                inputEl.value = '12/12/2012';
                dispatchFakeEvent(inputEl, 'input');
                fixture.detectChanges();

                expect(testComponent.handleDateTimeInput).toHaveBeenCalledTimes(
                    1
                );
                dispatchFakeEvent(inputEl, 'input');
                fixture.detectChanges();

                expect(testComponent.handleDateTimeInput).toHaveBeenCalledTimes(
                    1
                );
            });
        });

        describe('DateTimePicker with ISO strings', () => {
            let fixture: ComponentFixture<DateTimePickerWithISOStrings>;
            let testComponent: DateTimePickerWithISOStrings;

            beforeEach(async () => {
                fixture = createComponent(DateTimePickerWithISOStrings, [
                    provideOwlNativeDateTime()
                ]);
                fixture.detectChanges();
                testComponent = fixture.componentInstance;
            });

            afterEach(async () => {
                testComponent.dateTimePicker().close();
                fixture.detectChanges();
                await fixture.whenStable();
            });

            it('should coerce ISO strings', async () => {
                expect(() => fixture.detectChanges()).not.toThrow();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(testComponent.dateTimePicker().startAt()).toEqual(
                    new Date(2017, JUL, 1)
                );
                expect(testComponent.dateTimePickerInput().currentValue()).toEqual(
                    new Date(2017, JUN, 1)
                );
                expect(testComponent.dateTimePickerInput().min()).toEqual(
                    new Date(2017, JAN, 1)
                );
                expect(testComponent.dateTimePickerInput().max()).toEqual(
                    new Date(2017, DEC, 31)
                );
            });
        });

        describe('popup DateTimePicker with a panel class', () => {
            it('should take the panel class of each opening', async () => {
                TestBed.configureTestingModule({
                    imports: [DateTimePickerWithPanelClass],
                    providers: [provideOwlNativeDateTime()]
                });
                const fixture = TestBed.createComponent(DateTimePickerWithPanelClass);
                fixture.detectChanges();
                const picker = fixture.componentInstance.dateTimePicker();

                picker.open();
                fixture.detectChanges();
                await fixture.whenStable();
                expect(document.querySelector('.cdk-overlay-pane')!.classList).toContain('first-panel');

                picker.close();
                fixture.detectChanges();
                await fixture.whenStable();
                fixture.componentInstance.panelClass.set('second-panel');
                fixture.detectChanges();

                picker.open();
                fixture.detectChanges();
                await fixture.whenStable();
                const classes = document.querySelector('.cdk-overlay-pane')!.classList;
                expect(classes).toContain('second-panel');
                expect(classes).not.toContain('first-panel');

                picker.close();
                await fixture.whenStable();
            });
        });

        describe('DateTimePicker with events', () => {
            let fixture: ComponentFixture<DateTimePickerWithEvents>;
            let testComponent: DateTimePickerWithEvents;

            beforeEach(async () => {
                fixture = createComponent(DateTimePickerWithEvents, [
                    provideOwlNativeDateTime()
                ]);
                fixture.detectChanges();
                testComponent = fixture.componentInstance;
            });

            afterEach(async () => {
                testComponent.dateTimePicker().close();
                fixture.detectChanges();
                await fixture.whenStable();
            });

            it('should dispatch an event when a dateTimePicker is opened', async () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();

                expect(testComponent.openedSpy).toHaveBeenCalled();
            });

            it('should dispatch an event when a dateTimePicker is closed', async () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();

                testComponent.dateTimePicker().close();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(testComponent.closedSpy).toHaveBeenCalled();
            });

            it('should open and close at once when the animations are disabled', async () => {
                const picker = testComponent.dateTimePicker();
                picker.open();
                await fixture.whenStable();

                expect(testComponent.beforeOpenSpy).toHaveBeenCalledTimes(1);
                expect(testComponent.openedSpy).toHaveBeenCalledTimes(1);
                expect(picker.isOpen()).toBe(true);

                picker.close();

                expect(testComponent.beforeCloseSpy).toHaveBeenCalledTimes(1);
                expect(testComponent.closedSpy).toHaveBeenCalledTimes(1);
                expect(picker.isOpen()).toBe(false);
                expect(document.querySelector('owl-date-time-container')).toBeNull();
            });

            it('should give the selected value to afterPickerClosed, null when there is none', async () => {
                testComponent.dateTimePicker().open();
                fixture.detectChanges();
                await fixture.whenStable();

                testComponent.dateTimePicker().close();
                await fixture.whenStable();
                fixture.detectChanges();

                expect(testComponent.closedSpy).toHaveBeenCalledWith(null);
            });

        });
    });

    describe('DateTimePicker that opens on focus', () => {
        it('should give the focus back to the input and stay closed', async () => {
            const fixture = createComponent(DateTimePickerOpenOnFocus, [provideOwlNativeDateTime()]);
            fixture.detectChanges();
            const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
            const picker = fixture.componentInstance.dateTimePicker();

            input.focus();
            await fixture.whenStable();
            expect(picker.isOpen()).toBe(true);
            expect(document.activeElement).not.toBe(input);

            picker.close();
            await fixture.whenStable();

            expect(document.activeElement).toBe(input);
            expect(picker.isOpen()).toBe(false);
            expect(picker.opening).toBe(false);
        });
    });

    describe('with animations', () => {
        let animations: { finish(): void };
        let fixture: ComponentFixture<DateTimePickerWithEvents>;
        let testComponent: DateTimePickerWithEvents;

        beforeEach(() => {
            animations = mockAnimations();
            fixture = createComponent(DateTimePickerWithEvents, [provideOwlNativeDateTime()], [], [], true);
            fixture.detectChanges();
            testComponent = fixture.componentInstance;
        });

        it('should be open when its enter animation is done', async () => {
            const picker = testComponent.dateTimePicker();
            const opened = nextEmission(picker.afterPickerOpen);

            picker.open();
            await fixture.whenStable();

            // The enter animation runs
            expect(testComponent.beforeOpenSpy).toHaveBeenCalledTimes(1);
            expect(testComponent.openedSpy).not.toHaveBeenCalled();
            expect(picker.opening).toBe(true);
            expect(picker.isOpen()).toBe(false);

            animations.finish();
            await opened;

            expect(picker.opening).toBe(false);
            expect(picker.isOpen()).toBe(true);
        });

        it('should play the leave animation before it removes the popup', async () => {
            const picker = testComponent.dateTimePicker();
            const opened = nextEmission(picker.afterPickerOpen);
            picker.open();
            await fixture.whenStable();
            animations.finish();
            await opened;

            const closed = nextEmission(picker.afterPickerClosed);
            picker.close();

            // The container is still there while it fades out
            expect(testComponent.beforeCloseSpy).toHaveBeenCalledTimes(1);
            expect(testComponent.closedSpy).not.toHaveBeenCalled();
            expect(document.querySelector('.cdk-overlay-pane owl-date-time-container')).not.toBeNull();
            expect(picker.closing).toBe(true);

            animations.finish();
            await closed;

            expect(document.querySelector('.cdk-overlay-pane owl-date-time-container')).toBeNull();
            expect(picker.isOpen()).toBe(false);
            expect(testComponent.beforeCloseSpy).toHaveBeenCalledTimes(1);
        });

        it('should open at once when it is opened while its leave animation plays', async () => {
            const picker = testComponent.dateTimePicker();
            const opened = nextEmission(picker.afterPickerOpen);
            picker.open();
            await fixture.whenStable();
            animations.finish();
            await opened;

            picker.close();
            expect(picker.closing).toBe(true);
            picker.open();

            // The closing ends at once, and a new opening starts
            expect(testComponent.closedSpy).toHaveBeenCalledTimes(1);
            expect(picker.closing).toBe(false);
            expect(picker.opening).toBe(true);
            expect(document.querySelectorAll('.cdk-overlay-pane owl-date-time-container')).toHaveLength(1);

            // The end of the old leave animation does not close the new picker
            const openedAgain = nextEmission(picker.afterPickerOpen);
            await fixture.whenStable();
            animations.finish();
            await openedAgain;
            await fixture.whenStable();

            expect(picker.isOpen()).toBe(true);
            expect(testComponent.closedSpy).toHaveBeenCalledTimes(1);
            expect(document.querySelector('.cdk-overlay-pane owl-date-time-container')).not.toBeNull();
        });

        it('should close while it is opening', async () => {
            const picker = testComponent.dateTimePicker();
            picker.open();
            await fixture.whenStable();
            expect(picker.opening).toBe(true);

            // The enter animation is still running: the leave animation plays, the end of the enter one is ignored
            const closed = nextEmission(picker.afterPickerClosed);
            picker.close();
            animations.finish();
            await closed;

            expect(document.querySelector('.cdk-overlay-pane owl-date-time-container')).toBeNull();
            expect(picker.isOpen()).toBe(false);
            expect(picker.opening).toBe(false);
            expect(testComponent.openedSpy).not.toHaveBeenCalled();

            // It opens again
            const opened = nextEmission(picker.afterPickerOpen);
            picker.open();
            await fixture.whenStable();
            animations.finish();
            await opened;
            expect(picker.isOpen()).toBe(true);
        });
    });

    describe('with missing DateTimeAdapter and OWL_DATE_TIME_FORMATS', () => {
        it('should throw when created', () => {
            expect(() => createComponent(StandardDateTimePicker)).toThrow(
                /OwlDateTimePicker: No provider found for .*/
            );
        });
    });
});

@Component({
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS],
    template: `
        <input [owlDateTime]="dt" [value]="date()">
        <owl-date-time [opened]="opened()"
                       [disabled]="disabled()"
                       [pickerType]="pickerType()"
                       [pickerMode]="pickerMode()" #dt />
    `
})
class StandardDateTimePicker {
    readonly date = signal<Date | null>(new Date(2020, JAN, 1));
    readonly pickerType = signal<PickerType>('both');
    readonly pickerMode = signal<PickerMode>('popup');
    readonly opened = signal(false);
    readonly disabled = signal(false);
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');
    readonly dateTimePickerInput = viewChild.required(OwlDateTimeInput);
}

@Component({
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS],
    template: `
        <input [owlDateTime]="dt" [selectMode]="selectMode()" [values]="dates()">
        <owl-date-time [startAt]="startAt()" [endAt]="endAt()"
                       [pickerType]="pickerType()" #dt />
    `
})
class RangeDateTimePicker {
    readonly dates = signal<(Date | null)[] | null>([new Date(2020, JAN, 1), new Date(2020, FEB, 1)]);
    readonly selectMode = signal<SelectMode>('range');
    readonly pickerType = signal<PickerType>('both');
    readonly startAt = signal(new Date(2020, JAN, 1));
    readonly endAt = signal(new Date(2020, JAN, 2));
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');
    readonly dateTimePickerInput = viewChild.required(OwlDateTimeInput);
}

@Component({
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS],
    template: `
        <input [owlDateTime]="dt">
        <input [owlDateTime]="dt">
        <owl-date-time #dt />
    `
})
class MultiInputDateTimePicker { }

@Component({
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS],
    template: `
        <owl-date-time #dt />
    `
})
class NoInputDateTimePicker {
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');
}

@Component({
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS],
    template: `
        <input [owlDateTime]="dt" [value]="date()">
        <owl-date-time #dt [startAt]="startDate()" />
    `
})
class DateTimePickerWithStartAt {
    readonly date = signal(new Date(2020, JAN, 1));
    readonly startDate = signal(new Date(2010, JAN, 1));
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');
}

@Component({
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS],
    template: `
        <input [owlDateTime]="dt" [value]="date()">
        <owl-date-time #dt [startView]="startView()"
                       (monthSelected)="onMonthSelection()"
                       (yearSelected)="onYearSelection()" />
    `
})
class DateTimePickerWithStartView {
    readonly date = signal(new Date(2020, JAN, 1));
    readonly startView = signal<DateViewType>('month');
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');

    readonly onMonthSelection = vi.fn();
    readonly onYearSelection = vi.fn();
}

@Component({
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS],
    template: `
        <input [(ngModel)]="moment" [selectMode]="selectMode()" [owlDateTime]="dt">
        <owl-date-time #dt />
    `
})
class DateTimePickerWithNgModel {
    readonly moment = signal<(Date | null)[] | Date | null>(null);
    readonly selectMode = signal<SelectMode>('single');
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');
    readonly dateTimePickerInput = viewChild.required(OwlDateTimeInput);
}

@Component({
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS],
    template: `
        <input [formControl]="formControl"
               [owlDateTime]="dt"
               [owlDateTimeTrigger]="dt">
        <owl-date-time #dt />
    `
})
class DateTimePickerWithFormControl {
    readonly formControl = new FormControl<Date | null>(null);
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');
    readonly dateTimePickerInput = viewChild.required(OwlDateTimeInput);
    readonly dateTimePickerToggle = viewChild.required(OwlDateTimeTrigger);
}

@Component({
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS],
    template: `
        <input [owlDateTime]="dt">
        <button [owlDateTimeTrigger]="dt" [disabled]="triggerDisabled()">Icon</button>
        <span [owlDateTimeTrigger]="dt" [disabled]="triggerDisabled()">Icon</span>
        <owl-date-time [disabled]="disabled()" #dt />
    `
})
class DateTimePickerWithTrigger {
    readonly disabled = signal<boolean | undefined>(undefined);
    readonly triggerDisabled = signal<boolean | undefined>(undefined);
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');
    readonly dateTimePickerInput = viewChild.required(OwlDateTimeInput);
}

@Component({
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS],
    template: `
        <input [(ngModel)]="date" [min]="min()" [max]="max()"
               [owlDateTime]="dt"
               [owlDateTimeTrigger]="dt">
        <owl-date-time [showSecondsTimer]="true" #dt />
    `
})
class DateTimePickerWithMinAndMaxValidation {
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');
    readonly dateTimePickerInput = viewChild.required(OwlDateTimeInput);
    readonly dateTimePickerToggle = viewChild.required(OwlDateTimeTrigger);

    readonly date = signal<Date | null>(null);
    readonly min = signal<Date | null>(null);
    readonly max = signal<Date | null>(null);
}

@Component({
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS],
    template: `
        <input [(ngModel)]="date"
               [owlDateTimeFilter]="filter"
               [owlDateTime]="dt"
               [owlDateTimeTrigger]="dt">
        <owl-date-time [showSecondsTimer]="true" #dt />
    `
})
class DateTimePickerWithFilterValidation {
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');
    readonly dateTimePickerInput = viewChild.required(OwlDateTimeInput);
    readonly dateTimePickerToggle = viewChild.required(OwlDateTimeTrigger);
    readonly date = signal<Date | null>(null);
    readonly filter = (date: Date | null) => !!date && date.getDate() !== 1;
}

@Component({
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS],
    template: `
        <input [owlDateTime]="dt"
               [owlDateTimeTrigger]="dt"
               (change)="handleChange()"
               (input)="handleInput()"
               (dateTimeChange)="handleDateTimeChange()"
               (dateTimeInput)="handleDateTimeInput()">
        <owl-date-time [showSecondsTimer]="true" #dt />
    `
})
class DateTimePickerWithChangeAndInputEvents {
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');
    readonly dateTimePickerInput = viewChild.required(OwlDateTimeInput);
    readonly dateTimePickerToggle = viewChild.required(OwlDateTimeTrigger);

    readonly handleChange = vi.fn();
    readonly handleInput = vi.fn();
    readonly handleDateTimeChange = vi.fn();
    readonly handleDateTimeInput = vi.fn();
}

@Component({
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS],
    template: `
    <input [owlDateTime]="dt" [(ngModel)]="value" [min]="min()" [max]="max()">
    <owl-date-time #dt [startAt]="startAt()" />
  `
})
class DateTimePickerWithISOStrings {
    readonly value = signal(new Date(2017, JUN, 1).toISOString());
    readonly min = signal(new Date(2017, JAN, 1).toISOString());
    readonly max = signal(new Date(2017, DEC, 31).toISOString());
    readonly startAt = signal(new Date(2017, JUL, 1).toISOString());
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');
    readonly dateTimePickerInput = viewChild.required(OwlDateTimeInput);
}

@Component({
    imports: [FormsModule, ReactiveFormsModule, OWL_DATE_TIME_IMPORTS],
    template: `
    <input [(ngModel)]="selected" [owlDateTime]="dt">
    <owl-date-time (beforePickerOpen)="beforeOpenSpy()"
                   (afterPickerOpen)="openedSpy()"
                   (beforePickerClose)="beforeCloseSpy()"
                   (afterPickerClosed)="closedSpy($event)" #dt />
  `
})
class DateTimePickerWithEvents {
    readonly selected = signal<Date | null>(null);
    beforeOpenSpy = vi.fn();
    openedSpy = vi.fn();
    beforeCloseSpy = vi.fn();
    closedSpy = vi.fn();
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');
}

@Component({
    template: `
        <input [owlDateTime]="dt" (focus)="dt.open()">
        <owl-date-time #dt />
    `,
    imports: [OWL_DATE_TIME_IMPORTS]
})
class DateTimePickerOpenOnFocus {
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');
}

@Component({
    template: `
        <input [owlDateTime]="dt">
        <owl-date-time [panelClass]="panelClass()" #dt />
    `,
    imports: [OWL_DATE_TIME_IMPORTS]
})
class DateTimePickerWithPanelClass {
    readonly panelClass = signal('first-panel');
    readonly dateTimePicker = viewChild.required<OwlDateTime<Date>>('dt');
}
