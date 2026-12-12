import {
    Component,
    computed,
    forwardRef,
    inject,
    input,
    model,
    ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { getDayPeriodName, isHour12Locale } from '../utils/locale-utils';
import { DateTimeAdapter } from './adapters/date-time-adapter';
import {
    adapterLocale,
    hour12TimerInput,
    hourInOtherDayPeriod,
    hourOf12Clock,
    hourOfDay,
    numberInput,
} from './date-time-base';
import { NgxDateTimeIntl } from './date-time-intl';
import { NGX_DATE_TIME_OPTIONS } from './options';
import { NgxTimerBox } from './timer-box';

/** An input of an hour from 0 to 23, with the AM/PM button in the hour12Timer mode. A form control. */
@Component({
    selector: 'ngx-hour-input',
    exportAs: 'ngxHourInput',
    templateUrl: './hour-input.html',
    styleUrls: ['./hour-input.scss', './hour12.scss', './controls.scss'],
    encapsulation: ViewEncapsulation.None,
    imports: [NgxTimerBox],
    host: {
        class: 'ngx-hour-input',
    },
    providers: [
        { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NgxHourInput), multi: true },
    ],
})
export class NgxHourInput implements ControlValueAccessor {
    protected readonly pickerIntl = inject(NgxDateTimeIntl);
    private readonly options = inject(NGX_DATE_TIME_OPTIONS);

    readonly upBtnAriaLabel = input<string>();
    readonly downBtnAriaLabel = input<string>();

    /** The arrows go from the min to the max and back */
    readonly min = input(0);
    readonly max = input(23);

    /** Hours to change per step. Defaults to the stepHour global option. */
    readonly step = input(this.options.stepHour, { transform: numberInput(this.options.stepHour) });

    /** Whether the input has the 12-hour clock, null takes it from the locale. Defaults to the hour12Timer global option. */
    readonly hour12Timer = input<boolean | null, unknown>(this.options.hour12Timer, {
        transform: hour12TimerInput,
    });

    /** The locale of the date adapter, it works without one too */
    private readonly locale = adapterLocale(inject(DateTimeAdapter, { optional: true }));

    /** Whether the 12-hour clock is in use: the hour12Timer input, or the clock of the locale */
    protected readonly hour12Clock = computed(
        () => this.hour12Timer() ?? isHour12Locale(this.locale()),
    );

    /** The hour, from 0 to 23 */
    readonly value = model<number>();

    readonly disabled = model<boolean>();

    protected readonly isPM = computed(() => (this.value() ?? 0) >= 12);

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

    /** The value the box shows: the hour of the 12-hour clock in the hour12Timer mode */
    protected readonly boxValue = computed(() => {
        const hours = this.value();
        return hours === undefined || !this.hour12Clock() ? hours : hourOf12Clock(hours);
    });

    private onChange?: (value: number) => void;
    private onTouched?: () => void;

    /** Sets the typed hour: in the hour12Timer mode it is an hour of the 12-hour clock */
    setValueViaInput(hours: number): void {
        this.commitValue(this.hour12Clock() ? hourOfDay(hours, this.isPM()) : hours);
    }

    /** Sets the hour the arrows step to: past the max it is the min, past the min it is the max */
    setValue(hours: number): void {
        if (hours < this.min()) {
            this.commitValue(this.max());
        } else if (hours > this.max()) {
            this.commitValue(this.min());
        } else {
            this.commitValue(hours);
        }
    }

    /** Toggles AM and PM: the hour moves by 12 */
    protected setMeridiem(): void {
        const value = this.value();
        if (value !== undefined) {
            this.setValue(hourInOtherDayPeriod(value));
        }
    }

    /** An empty form control gives null: it is no hour, the box is empty */
    writeValue(value: number | null | undefined): void {
        this.value.set(value ?? undefined);
    }

    registerOnChange(fn: (value: number) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.disabled.set(isDisabled);
    }

    /** Sets the value from the user: the model emits it, and the form control takes it */
    private commitValue(value: number): void {
        this.value.set(value);
        this.onChange?.(value);
        this.onTouched?.();
    }
}
