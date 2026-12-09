import {
    booleanAttribute,
    computed,
    Directive,
    inject,
    input,
    numberAttribute,
    OutputEmitterRef,
    Signal,
    signal
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DateTimeAdapter, injectDateTimeAdapter, OWL_DATE_TIME_LOCALE } from './adapter/date-time-adapter';
import { injectDateTimeFormats } from './adapter/date-time-format';
import { OWL_DATE_TIME_OPTIONS } from './options';

let nextUniqueId = 0;

/** The locale of the date adapter as a signal, or the OWL_DATE_TIME_LOCALE without an adapter */
export function adapterLocale(adapter: DateTimeAdapter<unknown> | null): Signal<string> {
    return adapter
        ? toSignal(adapter.localeChanges, { initialValue: adapter.getLocale() })
        : signal(inject(OWL_DATE_TIME_LOCALE)).asReadonly();
}

export type PickerType = 'both' | 'calendar' | 'timer';

export type PickerMode = 'popup' | 'dialog' | 'inline';

export type SelectMode = 'single' | 'range' | 'rangeFrom' | 'rangeTo';

/** The views of the calendar */
export const DateView = {
    MONTH: 'month',
    YEAR: 'year',
    MULTI_YEARS: 'multi-years'
} as const;

/** A view of the calendar: 'month', 'year' or 'multi-years' */
export type DateViewType = (typeof DateView)[keyof typeof DateView];
export type DateView = DateViewType;

/**
 * The hour of the day for an hour of the 12-hour clock typed in the morning or the afternoon: 12 is noon or midnight.
 * Other hours are taken as they are.
 * @docs-private
 */
export function hourOfDay(hours: number, isPM: boolean): number {
    if (isPM && hours >= 1 && hours <= 11) {
        return hours + 12;
    }
    if (!isPM && hours === 12) {
        return 0;
    }
    return hours;
}

/**
 * The hour of the 12-hour clock for an hour of the day: 0 and 12 are 12, 13 is 1.
 * @docs-private
 */
export function hourOf12Clock(hours: number): number {
    return hours % 12 || 12;
}

/**
 * Whether the date can be selected: it passes the filter and is between the min and the max.
 * @docs-private
 */
export function isDateSelectable<T>(
    adapter: DateTimeAdapter<T>,
    date: T | null,
    filter: ((date: T) => boolean) | null | undefined,
    min: T | null,
    max: T | null
): boolean {
    return (
        date !== null &&
        (!filter || filter(date)) &&
        (min === null || adapter.compare(date, min) >= 0) &&
        (max === null || adapter.compare(date, max) <= 0)
    );
}

/**
 * The transform of a number input: a value that is not a number gives the fallback.
 * @docs-private
 */
export function numberInput(fallback: number): (value: unknown) => number {
    return value => numberAttribute(value, fallback);
}

/**
 * The transform of a date input: the adapter deserializes the value, anything but a valid date gives null.
 * @docs-private
 */
export function dateInput<T>(adapter: DateTimeAdapter<T>): (value: unknown) => T | null {
    return value => adapter.getValidDateOrNull(adapter.deserialize(value));
}

/**
 * The transform of the firstDayOfWeek inputs: a day from 0 (Sunday) to 6 (Saturday),
 * anything else gives null, the first day of the locale.
 * @docs-private
 */
export function firstDayOfWeekInput(value: unknown): number | null {
    if (value === null || value === undefined || value === '') {
        return null;
    }
    const day = numberAttribute(value, NaN);
    return day >= 0 && day <= 6 ? day : null;
}

/**
 * The transform of the hour12Timer inputs: null and undefined give null, the clock of the locale.
 * @docs-private
 */
export function hour12TimerInput(value: unknown): boolean | null {
    return value === null || value === undefined ? null : booleanAttribute(value);
}

/**
 * The transform of the selectMode inputs: it rejects an unknown mode.
 * @docs-private
 */
export function selectModeInput(mode: SelectMode): SelectMode {
    if (mode !== 'single' && mode !== 'range' && mode !== 'rangeFrom' && mode !== 'rangeTo') {
        throw Error('OwlDateTimeBase Error: invalid selectMode value!');
    }
    return mode;
}

/**
 * The base of owl-date-time and owl-date-time-inline: the inputs they share and what the container reads.
 * The inputs that have a global option take their default from it, see provideOwlDateTime.
 */
@Directive()
export abstract class OwlDateTimeBase<T> {
    /** The options of the level the picker is on */
    protected readonly options = inject(OWL_DATE_TIME_OPTIONS);

    protected readonly dateTimeAdapter = injectDateTimeAdapter<T>();

    protected readonly dateTimeFormats = injectDateTimeFormats();

    /** Deserializes the value of a date input: a valid date or null */
    protected readonly toDate = dateInput(this.dateTimeAdapter);

    /** Whether to show the second's timer. Global option. */
    readonly showSecondsTimer = input(this.options.showSecondsTimer, { transform: booleanAttribute });

    /** Whether the timer and the input have the 12-hour clock, null takes it from the locale. Global option. */
    readonly hour12Timer = input<boolean | null, unknown>(this.options.hour12Timer, { transform: hour12TimerInput });

    /** The view that the calendar should start in. */
    readonly startView = input<DateViewType>(DateView.MONTH);

    /** Whether to show calendar weeks in the calendar. Global option. */
    readonly showCalendarWeeks = input(this.options.showCalendarWeeks, { transform: booleanAttribute });

    /** Whether to show only the year and multi-year views. */
    readonly yearOnly = input(false, { transform: booleanAttribute });

    /** Whether to show only the multi-year view. */
    readonly multiyearOnly = input(false, { transform: booleanAttribute });

    /** Hours to change per step. Global option. */
    readonly stepHour = input(this.options.stepHour, { transform: numberInput(this.options.stepHour) });

    /** Minutes to change per step. Global option. */
    readonly stepMinute = input(this.options.stepMinute, { transform: numberInput(this.options.stepMinute) });

    /** Seconds to change per step. Global option. */
    readonly stepSecond = input(this.options.stepSecond, { transform: numberInput(this.options.stepSecond) });

    /**
     * Whether the hour, minute and second boxes go from the max to the min and back (59 → 0)
     * instead of carrying over to the next hour or day. Global option.
     */
    readonly wrapTimer = input(this.options.wrapTimer, { transform: booleanAttribute });

    /**
     * Milliseconds the hour, minute and second boxes wait after typing before applying the value,
     * 0 applies it at once. Global option.
     */
    readonly timerInputDebounce = input(this.options.timerInputDebounce, {
        transform: numberInput(this.options.timerInputDebounce)
    });

    /** The first day of week: 0 is Sunday, 6 is Saturday, null takes it from the locale. Global option. */
    readonly firstDayOfWeek = input<number | null, unknown>(this.options.firstDayOfWeek, {
        transform: firstDayOfWeekInput
    });

    /** Whether to hide dates in other months at the start or end of the current month. Global option. */
    readonly hideOtherMonths = input(this.options.hideOtherMonths, { transform: booleanAttribute });

    /**
     * For the range mode: when false, an inverted range ('from' after 'to' or 'to' before 'from')
     * is corrected on every change by setting both ends to the same value. When true, it is corrected only
     * when 'Set' is clicked or the other end is activated, so the time can be edited step by step.
     * Global option.
     */
    readonly lazyValidation = input(this.options.lazyValidation, { transform: booleanAttribute });

    readonly id = `owl-dt-picker-${nextUniqueId++}`;

    abstract readonly pickerMode: Signal<PickerMode>;

    abstract readonly pickerType: Signal<PickerType>;

    /** Whether the picker is disabled */
    abstract readonly isDisabled: Signal<boolean>;

    /** Whether the picker is open */
    abstract readonly isOpen: Signal<boolean>;

    /** The selected date while the picker is open */
    abstract readonly selected: Signal<T | null>;

    /** The selected dates while the picker is open, in the range modes */
    abstract readonly selecteds: Signal<(T | null)[]>;

    abstract readonly selectMode: Signal<SelectMode>;

    /** The date the picker opens at: the startAt input, otherwise the value */
    abstract readonly startDate: Signal<T | null>;

    /** The date the range picker gives its 'to' time from: the endAt input, otherwise the 'to' value */
    abstract readonly endDate: Signal<T | null>;

    abstract readonly minDateTime: Signal<T | null>;

    abstract readonly maxDateTime: Signal<T | null>;

    abstract readonly dateTimeFilter: Signal<((date: T | null) => boolean) | null>;

    abstract readonly yearSelected: OutputEmitterRef<T>;

    abstract readonly monthSelected: OutputEmitterRef<T>;

    abstract readonly dateSelected: OutputEmitterRef<T>;

    abstract select(date: T | (T | null)[]): void;

    /**
     * The format the value is shown in: the one of the picker type, with the seconds when the timer has them.
     * The calendar that selects a month or a year shows the month or the year.
     */
    readonly formatString = computed<unknown>(() => {
        const formats = this.dateTimeFormats;
        switch (this.pickerType()) {
            case 'both':
                return this.withTimer(formats.fullPickerInput);
            case 'calendar':
                if (this.multiyearOnly()) {
                    return formats.yearPickerInput ?? formats.datePickerInput;
                }
                if (this.yearOnly()) {
                    return formats.monthPickerInput ?? formats.datePickerInput;
                }
                return formats.datePickerInput;
            default:
                return this.withTimer(formats.timePickerInput);
        }
    });

    /**
     * The clock of the timer: the hour12Timer input, otherwise the clock of the format that has its own one,
     * so that the timer and the text of the input agree. Null takes it from the locale.
     */
    readonly timerHour12 = computed<boolean | null>(() => {
        const format = this.formatString();
        if (this.hour12Timer() !== null || !format || typeof format !== 'object') {
            return this.hour12Timer();
        }
        const { hour12, hourCycle }: Intl.DateTimeFormatOptions = format;
        return hour12 ?? (hourCycle ? hourCycle === 'h11' || hourCycle === 'h12' : null);
    });

    get isInSingleMode(): boolean {
        return this.selectMode() === 'single';
    }

    get isInRangeMode(): boolean {
        return this.selectMode() !== 'single';
    }

    /** Whether the date time is selectable: it passes the filter and is between the min and the max */
    dateTimeChecker(dateTime: T | null): boolean {
        return isDateSelectable(
            this.dateTimeAdapter,
            dateTime,
            this.dateTimeFilter(),
            this.minDateTime(),
            this.maxDateTime()
        );
    }

    /** Emits the year selected in the multi-year view. It is not a change of the selected date. */
    selectYear(normalizedYear: T): void {
        this.yearSelected.emit(normalizedYear);
    }

    /** Emits the month selected in the year view. It is not a change of the selected date. */
    selectMonth(normalizedMonth: T): void {
        this.monthSelected.emit(normalizedMonth);
    }

    /** Emits the date clicked in the month view */
    selectDate(normalizedDate: T): void {
        this.dateSelected.emit(normalizedDate);
    }

    /**
     * The format with the time of the timer: the seconds with showSecondsTimer, the clock of hour12Timer
     * unless the format has its own one. A format that is not Intl options (a string of a custom adapter) stays.
     */
    private withTimer(format: unknown): unknown {
        if (!format || typeof format !== 'object') {
            return format;
        }
        const timer: Intl.DateTimeFormatOptions = {};
        if (this.showSecondsTimer()) {
            timer.second = 'numeric';
        }
        const hour12 = this.hour12Timer();
        if (hour12 !== null && !('hour12' in format) && !('hourCycle' in format)) {
            timer.hour12 = hour12;
        }
        return Object.keys(timer).length ? { ...format, ...timer } : format;
    }
}
