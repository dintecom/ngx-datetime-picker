import {
    afterNextRender,
    booleanAttribute,
    Component,
    computed,
    ElementRef,
    inject,
    Injector,
    input,
    output,
    ViewEncapsulation,
} from '@angular/core';
import { addSeconds, differenceInSeconds, NgxDateTimeFields } from '../utils/date-fields';
import { getDayPeriodName, isHour12Locale } from '../utils/locale-utils';
import { injectDateTimeAdapter } from './adapters/date-time-adapter';
import {
    adapterLocale,
    currentFields,
    existingFields,
    hour12TimerInput,
    hourInOtherDayPeriod,
    hourOf12Clock,
    hourOfDay,
    isDateSelectable,
    momentInput,
    NGX_EDITED_DATE,
    numberInput,
} from './date-time-base';
import { NgxDateTimeIntl } from './date-time-intl';
import { NGX_DATE_TIME_OPTIONS } from './options';
import { NgxTimerBox } from './timer-box';

/** The seconds in a step of a box of the timer */
const SECONDS_IN = { hours: 3600, minutes: 60, seconds: 1 } as const;

/** A box of the timer */
type TimerUnit = keyof typeof SECONDS_IN;

/** The timer of a picker: the boxes of the hours, the minutes and the seconds, and the AM/PM button */
@Component({
    selector: 'ngx-date-time-timer',
    exportAs: 'ngxDateTimeTimer',
    templateUrl: './timer.html',
    styleUrls: ['./timer.scss', './hour12.scss'],
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'ngx-dt-timer',
        tabindex: '-1',
    },
    imports: [NgxTimerBox],
})
export class NgxTimer {
    private readonly injector = inject(Injector);
    private readonly elmRef = inject<ElementRef<HTMLElement>>(ElementRef);
    protected readonly pickerIntl = inject(NgxDateTimeIntl);

    private readonly options = inject(NGX_DATE_TIME_OPTIONS);
    /** The value that the picker of the timer changes: the steps keep its form */
    private readonly editedDate = inject(NGX_EDITED_DATE, { optional: true });
    private readonly dateTimeAdapter = injectDateTimeAdapter();

    /** The picker moment: the date and time the timer shows the time of, the current ones for no date */
    readonly pickerMoment = input<NgxDateTimeFields, NgxDateTimeFields | null | undefined>(
        currentFields(this.dateTimeAdapter),
        { transform: momentInput(this.dateTimeAdapter) },
    );

    /** The minimum selectable date time. */
    readonly minDateTime = input<NgxDateTimeFields | null>(null);

    /** The maximum selectable date time. */
    readonly maxDateTime = input<NgxDateTimeFields | null>(null);

    /** Whether to show the second's timer. Global option. */
    readonly showSecondsTimer = input(this.options.showSecondsTimer, {
        transform: booleanAttribute,
    });

    /** Whether the timer has the 12-hour clock, null takes it from the locale. Global option. */
    readonly hour12Timer = input<boolean | null, unknown>(this.options.hour12Timer, {
        transform: hour12TimerInput,
    });

    private readonly locale = adapterLocale(this.dateTimeAdapter);

    /** Whether the 12-hour clock is in use: the hour12Timer input, or the clock of the locale */
    protected readonly hour12Clock = computed(
        () => this.hour12Timer() ?? isHour12Locale(this.locale()),
    );

    /** Hours to change per step. Global option. */
    readonly stepHour = input(this.options.stepHour, {
        transform: numberInput(this.options.stepHour),
    });

    /** Minutes to change per step. Global option. */
    readonly stepMinute = input(this.options.stepMinute, {
        transform: numberInput(this.options.stepMinute),
    });

    /** Seconds to change per step. Global option. */
    readonly stepSecond = input(this.options.stepSecond, {
        transform: numberInput(this.options.stepSecond),
    });

    /** Whether the boxes go from the max to the min and back. Global option. */
    readonly wrapTimer = input(this.options.wrapTimer, { transform: booleanAttribute });

    /** Milliseconds the boxes wait after typing before applying the value. Global option. */
    readonly timerInputDebounce = input(this.options.timerInputDebounce, {
        transform: numberInput(this.options.timerInputDebounce),
    });

    /** Whether the timer is disabled: it takes no clicks, keys or focus */
    readonly disabled = input(false, { transform: booleanAttribute });

    /** Emits the picker moment with the time the user set */
    readonly selectedChange = output<NgxDateTimeFields>();

    /** The step of each box */
    private readonly steps = {
        hours: this.stepHour,
        minutes: this.stepMinute,
        seconds: this.stepSecond,
    };

    protected readonly hourValue = computed(() => this.pickerMoment().hours);

    protected readonly minuteValue = computed(() => this.pickerMoment().minutes);

    protected readonly secondValue = computed(() => this.pickerMoment().seconds);

    /** Whether the current timer moment is in PM */
    protected readonly isPM = computed(() => this.hourValue() >= 12);

    /** The value the hour box shows: the hour of the 12-hour clock in the hour12Timer mode */
    protected readonly hourBoxValue = computed(() => {
        const hours = this.hourValue();
        return this.hour12Clock() ? hourOf12Clock(hours) : hours;
    });

    /** The names of AM and PM: the labels, or the day periods of the locale. The button is as wide as the longer one */
    protected readonly hour12Labels = computed(() => {
        const labels = this.pickerIntl.labels();
        const locale = this.locale();
        return {
            am: labels.hour12AMLabel ?? getDayPeriodName(locale, false),
            pm: labels.hour12PMLabel ?? getDayPeriodName(locale, true),
        };
    });

    protected readonly hour12ButtonLabel = computed(() => {
        const { am, pm } = this.hour12Labels();
        return this.isPM() ? pm : am;
    });

    protected readonly upHourEnabled = computed(() => this.isStepEnabled('hours', this.stepHour()));
    protected readonly downHourEnabled = computed(() =>
        this.isStepEnabled('hours', -this.stepHour()),
    );
    protected readonly upMinuteEnabled = computed(() =>
        this.isStepEnabled('minutes', this.stepMinute()),
    );
    protected readonly downMinuteEnabled = computed(() =>
        this.isStepEnabled('minutes', -this.stepMinute()),
    );
    protected readonly upSecondEnabled = computed(() =>
        this.isStepEnabled('seconds', this.stepSecond()),
    );
    protected readonly downSecondEnabled = computed(() =>
        this.isStepEnabled('seconds', -this.stepSecond()),
    );

    /** Moves the focus to the timer */
    focus(): void {
        afterNextRender(() => this.elmRef.nativeElement.focus(), { injector: this.injector });
    }

    /** Sets the hour typed into the box: in the hour12Timer mode it is an hour of the 12-hour clock */
    protected setHourValueViaInput(hours: number): void {
        this.setField('hours', this.hour12Clock() ? hourOfDay(hours, this.isPM()) : hours);
    }

    /** Sets the hours, the minutes or the seconds */
    protected setField(unit: TimerUnit, value: number): void {
        this.selectedChange.emit(this.withField(unit, value));
    }

    /**
     * Applies a step of the arrows, the arrow keys or the wheel of a box: the value it steps to.
     * A step from the value of the timer moves the time by the step, over the time that the clock skips
     * when the summer time starts. A wrap (59 → 0) or a step from a typed value sets the field.
     */
    protected stepTo(unit: TimerUnit, value: number): void {
        const amount = value - this.pickerMoment()[unit];
        this.selectedChange.emit(
            Math.abs(amount) === this.steps[unit]()
                ? this.stepped(amount * SECONDS_IN[unit])
                : this.withField(unit, value),
        );
    }

    /** Toggles AM and PM: the hour moves by 12 */
    protected setMeridiem(event: Event): void {
        this.setField('hours', hourInOtherDayPeriod(this.hourValue()));
        event.preventDefault();
    }

    /** Whether the hours, the minutes or the seconds can step by the amount: the result is between the min and the max */
    private isStepEnabled(unit: TimerUnit, amount: number): boolean {
        const min = this.minDateTime();
        const max = this.maxDateTime();
        // Any step is enabled without a min and a max: its result, which the adapter gives, is not needed
        return (
            (min === null && max === null) ||
            isDateSelectable(this.stepResult(unit, amount), null, min, max)
        );
    }

    /** The time a step of the box gives, as stepTo() applies it: with wrapTimer past the end of the field it wraps */
    private stepResult(unit: TimerUnit, amount: number): NgxDateTimeFields {
        const value = this.pickerMoment()[unit] + amount;
        const max = unit === 'hours' ? 23 : 59;
        if (this.wrapTimer() && (value < 0 || value > max)) {
            return this.withField(unit, value < 0 ? max : 0);
        }
        return this.stepped(amount * SECONDS_IN[unit]);
    }

    /**
     * The picker moment with the hours, the minutes or the seconds set, at a time that the clock has.
     * A value past the end of the field carries over, as a step from a typed 59 minutes to 60 does:
     * the adapter gets no 10:60.
     */
    private withField(unit: TimerUnit, value: number): NgxDateTimeFields {
        const start = { ...this.pickerMoment(), [unit]: 0 };
        return this.existing(addSeconds(start, value * SECONDS_IN[unit]));
    }

    /**
     * The picker moment after the seconds on the clock, back when they are negative.
     * A step into the time that the clock skips when the summer time starts goes over it:
     * an hour up from 01:30 is 03:30, and an hour down from 03:30 is 01:30.
     */
    private stepped(seconds: number): NgxDateTimeFields {
        const target = addSeconds(this.pickerMoment(), seconds);
        const existing = this.existing(target);
        // The adapter moves a skipped time by what the clock skips, forward or back
        const skipped = differenceInSeconds(existing, target);
        return skipped === 0 || Math.sign(skipped) === Math.sign(seconds)
            ? existing
            : this.existing(addSeconds(target, -skipped));
    }

    /** The time as the adapter gives it back, in the form of the value that the picker changes */
    private existing(fields: NgxDateTimeFields): NgxDateTimeFields {
        return existingFields(this.dateTimeAdapter, fields, this.editedDate?.() ?? null);
    }
}
