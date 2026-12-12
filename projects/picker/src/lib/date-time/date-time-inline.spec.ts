import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { dispatchMouseEvent } from '../../test-helpers';
import { DateTimeAdapter } from './adapters/date-time-adapter';
import { provideNgxNativeDateAdapter } from './adapters/native-date/provide-native-date-adapter';
import { NgxSelectMode } from './date-time-base';
import { NgxDateTimeContainer } from './date-time-container';
import { NgxDateTimeInline } from './date-time-inline';

describe('NgxDateTimeInline', () => {
    function createComponent(): ComponentFixture<InlineWithValue> {
        TestBed.configureTestingModule({
            imports: [InlineWithValue],
            providers: [provideNgxNativeDateAdapter()],
        });
        const fixture = TestBed.createComponent(InlineWithValue);
        fixture.detectChanges();
        return fixture;
    }

    /** The picker moment of the container: the date and time on the local clock, as a date */
    function getPickerMoment(fixture: ComponentFixture<unknown>): Date | null {
        const container: NgxDateTimeContainer<Date> = fixture.debugElement.query(
            By.directive(NgxDateTimeContainer),
        ).componentInstance;
        const moment = container.pickerMoment();
        return moment && (TestBed.inject(DateTimeAdapter).fromFields(moment) as Date);
    }

    it('should show the date of the startAt input, otherwise of the value', () => {
        const fixture = createComponent();
        expect(getPickerMoment(fixture)).toEqual(new Date(2020, 0, 15));

        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
            imports: [InlineWithValue],
            providers: [provideNgxNativeDateAdapter()],
        });
        const withStartAt = TestBed.createComponent(InlineWithValue);
        withStartAt.componentInstance.startAt.set(new Date(2019, 5, 1));
        withStartAt.detectChanges();
        expect(getPickerMoment(withStartAt)).toEqual(new Date(2019, 5, 1));
    });

    describe('disabled', () => {
        function createDisabled(): ComponentFixture<InlineWithValue> {
            TestBed.configureTestingModule({
                imports: [InlineWithValue],
                providers: [provideNgxNativeDateAdapter()],
            });
            const fixture = TestBed.createComponent(InlineWithValue);
            fixture.componentInstance.disabled.set(true);
            fixture.detectChanges();
            return fixture;
        }

        it('should disable its buttons, timer inputs and days', () => {
            const fixture = createDisabled();
            const element: HTMLElement = fixture.nativeElement;
            const controls = () => [
                ...element.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input'),
            ];
            const cells = () => [...element.querySelectorAll('.ngx-dt-calendar-cell')];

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
            const ranges = [...fixture.nativeElement.querySelectorAll('.ngx-dt-container-range')];

            expect(ranges).toHaveLength(2);
            expect(ranges.every(range => range.getAttribute('tabindex') === '-1')).toBe(true);
            expect(ranges.every(range => range.getAttribute('aria-disabled') === 'true')).toBe(
                true,
            );

            dispatchMouseEvent(ranges[1], 'click');
            fixture.detectChanges();
            expect(ranges[1].getAttribute('aria-checked')).toBe('false');
        });

        it('should not select a day, move the calendar or change the time', () => {
            const fixture = createDisabled();
            const inline: NgxDateTimeInline<Date> = fixture.debugElement.query(
                By.directive(NgxDateTimeInline),
            ).componentInstance;
            const dates: Date[] = [];
            inline.dateSelected.subscribe(date => dates.push(date));

            dispatchMouseEvent(
                fixture.nativeElement.querySelector(
                    '.ngx-dt-calendar-cell[aria-label="January 20, 2020"]',
                ),
                'click',
            );
            fixture.detectChanges();
            dispatchMouseEvent(
                fixture.nativeElement.querySelector(
                    '.ngx-dt-timer-box .ngx-dt-control-arrow-button',
                ),
                'click',
            );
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

    describe('with [(value)] and [(values)]', () => {
        function createTwoWay(
            setup?: (component: InlineTwoWay) => void,
        ): ComponentFixture<InlineTwoWay> {
            TestBed.configureTestingModule({
                imports: [InlineTwoWay],
                providers: [provideNgxNativeDateAdapter()],
            });
            const fixture = TestBed.createComponent(InlineTwoWay);
            setup?.(fixture.componentInstance);
            fixture.detectChanges();
            return fixture;
        }

        function clickDay(fixture: ComponentFixture<unknown>, label: string): void {
            dispatchMouseEvent(
                fixture.nativeElement.querySelector(`.ngx-dt-calendar-cell[aria-label="${label}"]`),
                'click',
            );
            fixture.detectChanges();
        }

        it('should give the date selected in the picker to the bound value', () => {
            const fixture = createTwoWay();

            clickDay(fixture, 'January 20, 2020');

            expect(fixture.componentInstance.value()).toEqual(new Date(2020, 0, 20));
            expect(getPickerMoment(fixture)).toEqual(new Date(2020, 0, 20));
        });

        it('should give the dates selected in the picker to the bound values', () => {
            const fixture = createTwoWay(component => {
                component.selectMode.set('range');
                component.values.set([new Date(2020, 0, 15), null]);
            });

            clickDay(fixture, 'January 20, 2020');

            expect(fixture.componentInstance.values()).toEqual([
                new Date(2020, 0, 15),
                new Date(2020, 0, 20),
            ]);
        });

        it('should not emit a value that is set from the code', () => {
            const fixture = createTwoWay();
            const inline: NgxDateTimeInline<Date> = fixture.debugElement.query(
                By.directive(NgxDateTimeInline),
            ).componentInstance;
            const emitted: (Date | null)[] = [];
            inline.valueChange.subscribe(value => emitted.push(value));

            fixture.componentInstance.value.set(new Date(2021, 5, 20));
            fixture.detectChanges();
            expect(inline.selected()).toEqual(new Date(2021, 5, 20));
            expect(emitted).toEqual([]);

            clickDay(fixture, 'June 21, 2021');
            expect(emitted).toEqual([new Date(2021, 5, 21)]);
        });

        it("should write the 'from' and the 'to' in a new locale of the adapter", () => {
            const fixture = createTwoWay(component => {
                component.selectMode.set('range');
                component.values.set([new Date(2020, 0, 15), new Date(2020, 0, 20)]);
            });
            const texts = () =>
                [...fixture.nativeElement.querySelectorAll('.ngx-dt-container-info-value')].map(
                    value => value.textContent,
                );
            expect(texts()).toEqual(['1/15/2020', '1/20/2020']);

            TestBed.inject(DateTimeAdapter).setLocale('de-DE');
            fixture.detectChanges();

            expect(texts()).toEqual(['15.1.2020', '20.1.2020']);
        });
    });

    it('should take a value of a range that is not an array as an empty range', () => {
        TestBed.configureTestingModule({
            imports: [InlineRangeControl],
            providers: [provideNgxNativeDateAdapter()],
        });
        const fixture = TestBed.createComponent(InlineRangeControl);
        const inline = () =>
            fixture.debugElement.query(By.directive(NgxDateTimeInline))
                .componentInstance as NgxDateTimeInline<Date>;

        expect(() => fixture.detectChanges()).not.toThrow();
        expect(inline().selecteds()).toEqual([]);

        fixture.componentInstance.control.setValue('2020-01-15');
        expect(inline().selecteds()).toEqual([]);
    });
});

@Component({
    template: `
        <ngx-date-time-inline
            pickerType="date"
            [selectMode]="selectMode()"
            [(value)]="value"
            [(values)]="values"
        />
    `,
    imports: [NgxDateTimeInline],
})
class InlineTwoWay {
    readonly value = signal<Date | null>(new Date(2020, 0, 15));
    readonly values = signal<(Date | null)[]>([]);
    readonly selectMode = signal<NgxSelectMode>('single');
}

@Component({
    template: `
        <ngx-date-time-inline selectMode="range" [formControl]="control" />
    `,
    imports: [NgxDateTimeInline, ReactiveFormsModule],
})
class InlineRangeControl {
    readonly control = new FormControl<unknown>('');
}

@Component({
    template: `
        <ngx-date-time-inline
            [value]="value()"
            [startAt]="startAt()"
            [disabled]="disabled()"
            [selectMode]="selectMode()"
        />
    `,
    imports: [NgxDateTimeInline],
})
class InlineWithValue {
    readonly value = signal<Date | null>(new Date(2020, 0, 15));
    readonly startAt = signal<Date | null>(null);
    readonly disabled = signal(false);
    readonly selectMode = signal<NgxSelectMode>('single');
}

@Component({
    template: `
        <ngx-date-time-inline
            [selectMode]="selectMode()"
            [showSecondsTimer]="seconds()"
            [formControl]="control"
        />
    `,
    imports: [NgxDateTimeInline, ReactiveFormsModule],
})
class InlineSeconds {
    readonly selectMode = signal<NgxSelectMode>('single');
    readonly seconds = signal(false);
    readonly control = new FormControl<unknown>(new Date(2026, 1, 13, 9, 36, 33));
}

describe('NgxDateTimeInline seconds', () => {
    function create(
        configure: (component: InlineSeconds) => void = () => undefined,
    ): ComponentFixture<InlineSeconds> {
        TestBed.configureTestingModule({ providers: [provideNgxNativeDateAdapter()] });
        const fixture = TestBed.createComponent(InlineSeconds);
        configure(fixture.componentInstance);
        fixture.detectChanges();
        return fixture;
    }

    function click(fixture: ComponentFixture<InlineSeconds>, selector: string): void {
        dispatchMouseEvent(fixture.nativeElement.querySelector(selector), 'click');
        fixture.detectChanges();
    }

    const HOUR_UP = '.ngx-dt-timer .ngx-dt-control-arrow-button';

    it('should set a time without the seconds that the timer does not show', () => {
        const fixture = create();
        click(fixture, HOUR_UP);
        expect(fixture.componentInstance.control.value).toEqual(new Date(2026, 1, 13, 10, 36, 0));

        click(fixture, '.ngx-dt-calendar-cell[aria-label="February 14, 2026"]');
        expect(fixture.componentInstance.control.value).toEqual(new Date(2026, 1, 14, 10, 36, 0));
    });

    it('should give a picked day the time without the seconds that the timer does not show', () => {
        const fixture = create();
        click(fixture, '.ngx-dt-calendar-cell[aria-label="February 14, 2026"]');
        expect(fixture.componentInstance.control.value).toEqual(new Date(2026, 1, 14, 9, 36, 0));
    });

    it('should keep the seconds that the timer shows', () => {
        const fixture = create(component => component.seconds.set(true));
        click(fixture, HOUR_UP);
        expect(fixture.componentInstance.control.value).toEqual(new Date(2026, 1, 13, 10, 36, 33));
    });

    it('should give a new end of a range the time of the old one without the seconds that the timer does not show', () => {
        const fixture = create(component => {
            component.selectMode.set('range');
            component.control.setValue([
                new Date(2026, 1, 13, 9, 36, 33),
                new Date(2026, 1, 20, 10, 15, 33),
            ]);
        });
        click(fixture, '.ngx-dt-calendar-cell[aria-label="February 10, 2026"]');
        expect(fixture.componentInstance.control.value).toEqual([
            new Date(2026, 1, 10, 9, 36, 0),
            null,
        ]);
    });
});
