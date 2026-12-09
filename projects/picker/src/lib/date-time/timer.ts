import {
    booleanAttribute,
    Component,
    computed,
    ElementRef,
    Injector,
    afterNextRender,
    inject,
    input,
    output
} from '@angular/core';
import { OwlDateTimeIntl } from './date-time-intl';
import { injectDateTimeAdapter } from './adapter/date-time-adapter';
import { OwlTimerBox } from './timer-box';
import {
    adapterLocale,
    dateInput,
    hour12TimerInput,
    hourOf12Clock,
    hourOfDay,
    numberInput
} from './date-time-base';
import { getDayPeriodName, isHour12Locale } from '../utils/date-utils';
import { OWL_DATE_TIME_OPTIONS } from './options';

/** The seconds in a step of a box of the timer */
const SECONDS_IN = { Hours: 3600, Minutes: 60, Seconds: 1 } as const;

/** A box of the timer */
type TimerUnit = keyof typeof SECONDS_IN;

/** The timer of a picker: the boxes of the hours, the minutes and the seconds, and the AM/PM button */
@Component({
    selector: 'owl-date-time-timer',
    exportAs: 'owlDateTimeTimer',
    templateUrl: './timer.html',
    host: {
        class: 'owl-dt-timer',
        tabindex: '-1'
    },
    imports: [OwlTimerBox]
})
export class OwlTimer<T> {
    private readonly injector = inject(Injector);
    private readonly elmRef = inject<ElementRef<HTMLElement>>(ElementRef);
    protected readonly pickerIntl = inject(OwlDateTimeIntl);

    private readonly options = inject(OWL_DATE_TIME_OPTIONS);
    private readonly dateTimeAdapter = injectDateTimeAdapter<T>();
    private readonly toDate = dateInput(this.dateTimeAdapter);

    /** The current picker moment */
    readonly pickerMoment = input<T, unknown>(this.dateTimeAdapter.now(), {
        transform: value => this.toDate(value) ?? this.dateTimeAdapter.now()
    });

    /** The minimum selectable date time. */
    readonly minDateTime = input<T | null, unknown>(null, { transform: this.toDate });

    /** The maximum selectable date time. */
    readonly maxDateTime = input<T | null, unknown>(null, { transform: this.toDate });

    /** Whether to show the second's timer. Global option. */
    readonly showSecondsTimer = input(this.options.showSecondsTimer, { transform: booleanAttribute });

    /** Whether the timer has the 12-hour clock, null takes it from the locale. Global option. */
    readonly hour12Timer = input<boolean | null, unknown>(this.options.hour12Timer, { transform: hour12TimerInput });

    private readonly locale = adapterLocale(this.dateTimeAdapter);

    /** Whether the 12-hour clock is in use: the hour12Timer input, or the clock of the locale */
    readonly hour12Clock = computed(() => this.hour12Timer() ?? isHour12Locale(this.locale()));

    /** Hours to change per step. Global option. */
    readonly stepHour = input(this.options.stepHour, { transform: numberInput(this.options.stepHour) });

    /** Minutes to change per step. Global option. */
    readonly stepMinute = input(this.options.stepMinute, { transform: numberInput(this.options.stepMinute) });

    /** Seconds to change per step. Global option. */
    readonly stepSecond = input(this.options.stepSecond, { transform: numberInput(this.options.stepSecond) });

    /** Whether the boxes go from the max to the min and back. Global option. */
    readonly wrapTimer = input(this.options.wrapTimer, { transform: booleanAttribute });

    /** Milliseconds the boxes wait after typing before applying the value. Global option. */
    readonly timerInputDebounce = input(this.options.timerInputDebounce, {
        transform: numberInput(this.options.timerInputDebounce)
    });

    /** Whether the timer is disabled: it takes no clicks, keys or focus */
    readonly disabled = input(false, { transform: booleanAttribute });

    readonly selectedChange = output<T>();

    readonly hourValue = computed(() => this.dateTimeAdapter.getHours(this.pickerMoment()));

    readonly minuteValue = computed(() => this.dateTimeAdapter.getMinutes(this.pickerMoment()));

    readonly secondValue = computed(() => this.dateTimeAdapter.getSeconds(this.pickerMoment()));

    /** Whether the current timer moment is in PM */
    readonly isPM = computed(() => this.hourValue() >= 12);

    /** The value the hour box shows: the hour of the 12-hour clock in the hour12Timer mode */
    readonly hourBoxValue = computed(() => {
        const hours = this.hourValue();
        return this.hour12Clock() ? hourOf12Clock(hours) : hours;
    });

    readonly hour12ButtonLabel = computed(() => {
        const labels = this.pickerIntl.labels();
        const isPM = this.isPM();
        return (isPM ? labels.hour12PMLabel : labels.hour12AMLabel) ?? getDayPeriodName(this.locale(), isPM);
    });

    protected readonly upHourEnabled = computed(() => this.isStepEnabled('Hours', this.stepHour()));
    protected readonly downHourEnabled = computed(() => this.isStepEnabled('Hours', -this.stepHour()));
    protected readonly upMinuteEnabled = computed(() => this.isStepEnabled('Minutes', this.stepMinute()));
    protected readonly downMinuteEnabled = computed(() => this.isStepEnabled('Minutes', -this.stepMinute()));
    protected readonly upSecondEnabled = computed(() => this.isStepEnabled('Seconds', this.stepSecond()));
    protected readonly downSecondEnabled = computed(() => this.isStepEnabled('Seconds', -this.stepSecond()));

    /** Moves the focus to the timer */
    focus(): void {
        afterNextRender(() => this.elmRef.nativeElement.focus(), { injector: this.injector });
    }

    /** Sets the hour typed into the box: in the hour12Timer mode it is an hour of the 12-hour clock */
    setHourValueViaInput(hours: number): void {
        this.setHourValue(this.hour12Clock() ? hourOfDay(hours, this.isPM()) : hours);
    }

    setHourValue(hours: number): void {
        this.selectedChange.emit(this.dateTimeAdapter.setHours(this.pickerMoment(), hours));
    }

    setMinuteValue(minutes: number): void {
        this.selectedChange.emit(this.dateTimeAdapter.setMinutes(this.pickerMoment(), minutes));
    }

    setSecondValue(seconds: number): void {
        this.selectedChange.emit(this.dateTimeAdapter.setSeconds(this.pickerMoment(), seconds));
    }

    /**
     * Applies a step of the arrows, the arrow keys or the wheel of a box: the value it steps to.
     * A step from the value of the timer moves the time by the step, over the hour that the clock skips
     * or repeats when the summer time starts or ends. A wrap (59 → 0) or a step from a typed value sets the field.
     */
    protected stepTo(unit: TimerUnit, value: number): void {
        const adapter = this.dateTimeAdapter;
        const moment = this.pickerMoment();
        const amount = value - adapter[`get${unit}`](moment);
        this.selectedChange.emit(
            Math.abs(amount) === this.stepOf(unit)
                ? adapter.addSeconds(moment, amount * SECONDS_IN[unit])
                : adapter[`set${unit}`](moment, value)
        );
    }

    /** Toggle AM and PM: the hour moves by 12 */
    setMeridiem(event: Event): void {
        const hours = this.hourValue() + (this.isPM() ? -12 : 12);
        if (hours >= 0 && hours <= 23) {
            this.setHourValue(hours);
        }
        event.preventDefault();
    }

    /** Whether the hours, the minutes or the seconds can step by the amount: the result is between the min and the max */
    private isStepEnabled(unit: TimerUnit, amount: number): boolean {
        const adapter = this.dateTimeAdapter;
        const result = this.stepResult(unit, amount);
        const min = this.minDateTime();
        const max = this.maxDateTime();
        return (min === null || adapter.compare(result, min) >= 0) && (max === null || adapter.compare(result, max) <= 0);
    }

    /** The time a step of the box gives, as stepTo() applies it: with wrapTimer past the end of the field it wraps */
    private stepResult(unit: TimerUnit, amount: number): T {
        const adapter = this.dateTimeAdapter;
        const moment = this.pickerMoment();
        const value = adapter[`get${unit}`](moment) + amount;
        const max = unit === 'Hours' ? 23 : 59;
        if (this.wrapTimer() && (value < 0 || value > max)) {
            return adapter[`set${unit}`](moment, value < 0 ? max : 0);
        }
        return adapter.addSeconds(moment, amount * SECONDS_IN[unit]);
    }

    private stepOf(unit: TimerUnit): number {
        switch (unit) {
            case 'Hours':
                return this.stepHour();
            case 'Minutes':
                return this.stepMinute();
            default:
                return this.stepSecond();
        }
    }
}
