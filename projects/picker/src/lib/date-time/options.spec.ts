import {
    Component,
    createEnvironmentInjector,
    EnvironmentInjector,
    inject,
    Provider,
    Type
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
    BlockScrollStrategy,
    NoopScrollStrategy,
    Overlay,
    ScrollStrategy
} from '@angular/cdk/overlay';
import { NgxDateTimeInput } from './date-time-input';
import { NgxDateTime } from './date-time';
import { NgxDateTimeInline } from './date-time-inline';
import { NgxCalendar } from './calendar';
import { NgxTimer } from './timer';
import { NgxTimerBox } from './timer-box';
import { NgxHourInput } from './hour-input';
import { NgxMonthView } from './month-view';
import { NgxDateTimeTrigger } from './date-time-trigger';
import { provideNgxNativeDateAdapter } from './adapters/native-date/provide-native-date-adapter';
import {
    defaultNgxDateTimeOptions,
    NGX_DATE_TIME_OPTIONS,
    NgxDateTimeOptions,
    provideNgxDateTime
} from './options';

const TEMPLATE = `<input [ngxDateTime]="d"><ngx-date-time #d />`;
const IMPORTS = [NgxDateTimeInput, NgxDateTime];

@Component({ template: TEMPLATE, imports: IMPORTS })
class Plain {}

@Component({
    template: TEMPLATE,
    imports: IMPORTS,
    providers: [provideNgxDateTime({ wrapTimer: true, multiYear: { yearRows: 5 } })]
})
class PageOptions {}

@Component({
    template: `
        <input [ngxDateTime]="d" rangeSeparator="~">
        <ngx-date-time [wrapTimer]="false" [stepMinute]="5" [scrollStrategy]="strategy" #d />
    `,
    imports: IMPORTS,
    providers: [provideNgxDateTime({ wrapTimer: true, stepMinute: 15 })]
})
class Inputs {
    readonly strategy: ScrollStrategy = inject(Overlay).scrollStrategies.noop();
}

@Component({
    template: TEMPLATE,
    imports: IMPORTS,
    providers: [
        provideNgxDateTime({
            scrollStrategy: () => inject(Overlay).scrollStrategies.noop()
        })
    ]
})
class PageScrollStrategy {}

@Component({
    template: `
        <ngx-date-time-inline />
        <ngx-date-time-calendar />
        <ngx-date-time-month-view />
        <ngx-date-time-timer />
        <ngx-date-time-timer-box [min]="0" [max]="59" />
        <ngx-hour-input />
        <button [ngxDateTimeTrigger]="d">Open</button>
        <input [ngxDateTime]="d"><ngx-date-time #d />
    `,
    imports: [
        ...IMPORTS,
        NgxDateTimeInline,
        NgxCalendar,
        NgxMonthView,
        NgxTimer,
        NgxTimerBox,
        NgxHourInput,
        NgxDateTimeTrigger
    ]
})
class AllComponents {}

describe('provideNgxDateTime', () => {
    function createComponent<C>(
        component: Type<C>,
        providers: Provider[] = []
    ): ComponentFixture<C> {
        TestBed.configureTestingModule({
            imports: [component],
            providers: [
                provideNgxNativeDateAdapter(),
                ...providers
            ]
        });
        const fixture = TestBed.createComponent(component);
        fixture.detectChanges();
        return fixture;
    }

    function get<D>(fixture: ComponentFixture<unknown>, type: Type<D>): D {
        const element = fixture.debugElement.query(By.directive(type));
        return element.injector.get(type);
    }

    function getInput(fixture: ComponentFixture<unknown>): NgxDateTimeInput<Date> {
        return get(fixture, NgxDateTimeInput) as NgxDateTimeInput<Date>;
    }

    function getPicker(fixture: ComponentFixture<unknown>): NgxDateTime<Date> {
        return get(fixture, NgxDateTime) as NgxDateTime<Date>;
    }

    /** The options as the content of the picker gets them */
    function getOptions(fixture: ComponentFixture<unknown>): NgxDateTimeOptions {
        return fixture.debugElement
            .query(By.directive(NgxDateTime))
            .injector.get(NGX_DATE_TIME_OPTIONS);
    }

    /** The scroll strategy the popup of the picker is created with */
    function openPopup(fixture: ComponentFixture<unknown>): ScrollStrategy | undefined {
        getPicker(fixture).open();
        fixture.detectChanges();
        return getPicker(fixture)['popupRef']!.getConfig().scrollStrategy;
    }

    describe('without any options', () => {
        it('should have the default options with no providers of the library', () => {
            const fixture = createComponent(Plain);
            const defaults = defaultNgxDateTimeOptions();
            const picker = getPicker(fixture);

            expect(getInput(fixture).rangeSeparator()).toBe(defaults.rangeSeparator);
            expect(picker.wrapTimer()).toBe(defaults.wrapTimer);
            expect(picker.lazyValidation()).toBe(defaults.lazyValidation);
            expect(picker.timerInputDebounce()).toBe(defaults.timerInputDebounce);
            expect(picker.pickerMode()).toBe(defaults.pickerMode);
            expect(picker.hour12Timer()).toBe(defaults.hour12Timer);
            expect(picker.stepMinute()).toBe(defaults.stepMinute);
            expect(picker.firstDayOfWeek()).toBeNull();
            expect(getOptions(fixture).multiYear).toEqual(defaults.multiYear);
        });

        it('should block the scroll under the popup', () => {
            const fixture = createComponent(Plain);

            expect(openPopup(fixture)).toBeInstanceOf(BlockScrollStrategy);
        });
    });

    describe('in the application config', () => {
        it('should change the given options only', () => {
            const fixture = createComponent(Plain, [
                provideNgxDateTime({ rangeSeparator: '~', multiYear: { yearRows: 4 } })
            ]);
            const defaults = defaultNgxDateTimeOptions();

            expect(getInput(fixture).rangeSeparator()).toBe('~');
            expect(getPicker(fixture).wrapTimer()).toBe(defaults.wrapTimer);
            expect(getPicker(fixture).timerInputDebounce()).toBe(defaults.timerInputDebounce);
            expect(getOptions(fixture).multiYear).toEqual({
                yearRows: 4,
                yearsPerRow: defaults.multiYear.yearsPerRow
            });
        });

        it('should keep the option of the level above for an undefined one', () => {
            const fixture = createComponent(Plain, [
                provideNgxDateTime({ rangeSeparator: undefined, timerInputDebounce: 0 })
            ]);

            expect(getInput(fixture).rangeSeparator()).toBe('-');
            expect(getPicker(fixture).timerInputDebounce()).toBe(0);
        });

        it('should give its options to every component of the library', () => {
            const fixture = createComponent(AllComponents, [
                provideNgxDateTime({
                    hour12Timer: true,
                    showSecondsTimer: true,
                    stepHour: 2,
                    stepMinute: 15,
                    stepSecond: 10,
                    wrapTimer: true,
                    timerInputDebounce: 0,
                    firstDayOfWeek: 1,
                    hideOtherMonths: true,
                    showCalendarWeeks: true,
                    lazyValidation: true,
                    pickerMode: 'dialog',
                    rangeSeparator: '~'
                })
            ]);

            const inline = get(fixture, NgxDateTimeInline);
            expect(inline.hour12Timer()).toBe(true);
            expect(inline.stepMinute()).toBe(15);
            expect(inline.firstDayOfWeek()).toBe(1);
            expect(inline.lazyValidation()).toBe(true);

            const calendar = get(fixture, NgxCalendar);
            expect(calendar.firstDayOfWeek()).toBe(1);
            expect(calendar.hideOtherMonths()).toBe(true);
            expect(calendar.showCalendarWeeks()).toBe(true);

            // The month view of the calendar, and the one on its own
            for (const element of fixture.debugElement.queryAll(By.directive(NgxMonthView))) {
                const monthView = element.injector.get(NgxMonthView);
                expect(monthView.weekStart()).toBe(1);
                expect(monthView.hideOtherMonths()).toBe(true);
            }

            const timer = get(fixture, NgxTimer);
            expect(timer.hour12Timer()).toBe(true);
            expect(timer.showSecondsTimer()).toBe(true);
            expect(timer.stepHour()).toBe(2);
            expect(timer.stepMinute()).toBe(15);
            expect(timer.stepSecond()).toBe(10);
            expect(timer.wrapTimer()).toBe(true);
            expect(timer.timerInputDebounce()).toBe(0);

            const timerBox = get(fixture, NgxTimerBox);
            expect(timerBox.wrap()).toBe(true);
            expect(timerBox.inputDebounce()).toBe(0);

            const hourInput = get(fixture, NgxHourInput);
            expect(hourInput.hour12Timer()).toBe(true);
            expect(hourInput.step()).toBe(2);

            const picker = getPicker(fixture);
            expect(picker.pickerMode()).toBe('dialog');
            expect(picker.showSecondsTimer()).toBe(true);

            const input = getInput(fixture);
            expect(input.rangeSeparator()).toBe('~');
        });
    });

    describe('in a route', () => {
        it('should put its options over the ones of the application', () => {
            TestBed.configureTestingModule({
                providers: [
                    provideNgxDateTime({ rangeSeparator: '~', multiYear: { yearRows: 4 } })
                ]
            });
            const route = createEnvironmentInjector(
                [provideNgxDateTime({ wrapTimer: true, multiYear: { yearsPerRow: 5 } })],
                TestBed.inject(EnvironmentInjector)
            );
            const options = route.get(NGX_DATE_TIME_OPTIONS);

            expect(options.rangeSeparator).toBe('~');
            expect(options.wrapTimer).toBe(true);
            expect(options.multiYear).toEqual({ yearRows: 4, yearsPerRow: 5 });
            // The application keeps its own options
            expect(TestBed.inject(NGX_DATE_TIME_OPTIONS).wrapTimer).toBe(false);
        });
    });

    describe('in a component', () => {
        it('should put its options over the ones of the application', () => {
            const fixture = createComponent(PageOptions, [
                provideNgxDateTime({ rangeSeparator: '~', multiYear: { yearsPerRow: 4 } })
            ]);

            expect(getInput(fixture).rangeSeparator()).toBe('~');
            expect(getPicker(fixture).wrapTimer()).toBe(true);
            expect(getOptions(fixture).multiYear).toEqual({ yearRows: 5, yearsPerRow: 4 });
        });

        it('should put its options over the default ones', () => {
            const fixture = createComponent(PageOptions);
            const defaults = defaultNgxDateTimeOptions();

            expect(getInput(fixture).rangeSeparator()).toBe('-');
            expect(getPicker(fixture).wrapTimer()).toBe(true);
            expect(getOptions(fixture).multiYear).toEqual({
                yearRows: 5,
                yearsPerRow: defaults.multiYear.yearsPerRow
            });
        });
    });

    describe('on an element', () => {
        it('should let the inputs win over the options', () => {
            const fixture = createComponent(Inputs, [
                provideNgxDateTime({ rangeSeparator: '-' })
            ]);

            expect(getInput(fixture).rangeSeparator()).toBe('~');
            expect(getPicker(fixture).wrapTimer()).toBe(false);
            expect(getPicker(fixture).stepMinute()).toBe(5);
        });
    });

    describe('scrollStrategy', () => {
        it('should create the strategy of the popup in an injection context', () => {
            let calls = 0;
            const fixture = createComponent(Plain, [
                provideNgxDateTime({
                    scrollStrategy: () => {
                        calls++;
                        return inject(Overlay).scrollStrategies.noop();
                    }
                })
            ]);

            expect(openPopup(fixture)).toBeInstanceOf(NoopScrollStrategy);
            expect(calls).toBe(1);
        });

        it('should take the strategy of the component over the one of the application', () => {
            const fixture = createComponent(PageScrollStrategy, [
                provideNgxDateTime({
                    scrollStrategy: () => inject(Overlay).scrollStrategies.reposition()
                })
            ]);

            expect(openPopup(fixture)).toBeInstanceOf(NoopScrollStrategy);
        });

        it('should let the input win over the option', () => {
            const fixture = createComponent(Inputs, [
                provideNgxDateTime({
                    scrollStrategy: () => inject(Overlay).scrollStrategies.reposition()
                })
            ]);

            expect(openPopup(fixture)).toBe(fixture.componentInstance.strategy);
        });
    });
});
