import {
    booleanAttribute,
    computed,
    Directive,
    effect,
    inject,
    InjectionToken,
    input,
    isDevMode,
    numberAttribute,
    OutputEmitterRef,
    Signal,
    signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
    addDays,
    compareFields,
    endOfDay,
    isSameFields,
    NgxDateTimeFields,
    startOfDay,
    withTimeOf,
} from '../utils/date-fields';
import {
    DateTimeAdapter,
    injectDateTimeAdapter,
    NGX_DATE_TIME_LOCALE,
} from './adapters/date-time-adapter';
import { injectDateTimeFormats } from './adapters/date-time-format';
import { DateTimeCalendar } from './calendars/date-time-calendar';
import { injectDateTimeCalendar } from './calendars/provide-calendar';
import {
    earliestRangeStart,
    latestRangeEnd,
    NgxDateTimeDuration,
    NgxDurationPrecision,
} from './date-time-duration';
import { NGX_DATE_TIME_OPTIONS } from './options';

let nextUniqueId = 0;

/**
 * The value that the container of a picker changes: the timer inside it keeps the form of this value.
 * @docs-private
 */
export const NGX_EDITED_DATE = new InjectionToken<Signal<unknown>>('NGX_EDITED_DATE');

/** A date and time that no change of the clock moves, to see what a new value of the adapter keeps */
const PROBE_FIELDS: NgxDateTimeFields = {
    year: 2000,
    month: 0,
    date: 15,
    hours: 12,
    minutes: 34,
    seconds: 56,
};

const TIME_LOST =
    'NgxDateTimePicker: The date adapter makes a new value without the time, and the picker shows a timer: ' +
    'the time set in a picker without a value is lost. Show the calendar only (pickerType="date"), ' +
    "or let the adapter make the values with the time (kind: 'dateTime' of the ISO 8601 strings adapter).";

const DATE_LOST =
    'NgxDateTimePicker: The date adapter makes a new value without the date, and the picker shows a calendar: ' +
    'the date picked in a picker without a value is lost. Show the timer only (pickerType="time"), ' +
    "or let the adapter make the values with the date (kind: 'dateTime' of the ISO 8601 strings adapter).";

/**
 * Warns in the development mode when the date adapter writes no texts in the calendar: once for each picker
 * and calendar component, again for a calendar that changes. Runs in an injection context.
 * @docs-private
 */
export function warnOfUnsupportedCalendar(
    adapter: DateTimeAdapter<unknown>,
    calendar: DateTimeCalendar,
): void {
    if (!isDevMode()) {
        return;
    }
    const warned = new Set<string>();
    effect(() => {
        const message =
            `NgxDateTimePicker: The date adapter writes no texts in the calendar "${calendar.id}": the picker shows ` +
            'its days, the input and the names are in the calendar of the adapter. Use an adapter that ' +
            'extends IntlDateTimeAdapter for a calendar of Intl, or one that supports the calendar ' +
            '(supportsCalendar()).';
        if (!adapter.supportsCalendar(calendar) && !warned.has(message)) {
            warned.add(message);
            console.warn(message);
        }
    });
}

/**
 * The locale of the date adapter as a signal, or the NGX_DATE_TIME_LOCALE without an adapter.
 * Each change of the locale of the adapter notifies, one to the same locale too: the adapter changes its texts
 * with it, as the one of the ISO 8601 strings does when its time zone changes.
 */
export function adapterLocale(adapter: DateTimeAdapter<unknown> | null): Signal<string> {
    return adapter
        ? toSignal(adapter.localeChanges, { initialValue: adapter.getLocale(), equal: () => false })
        : signal(inject(NGX_DATE_TIME_LOCALE)).asReadonly();
}

/** What a picker shows: the calendar and the timer, the calendar only or the timer only */
export type NgxPickerType = 'dateTime' | 'date' | 'time';

export type NgxPickerMode = 'popup' | 'dialog' | 'inline';

export type NgxSelectMode = 'single' | 'range' | 'rangeFrom' | 'rangeTo';

/** The views of the calendar */
export const NgxCalendarView = {
    MONTH: 'month',
    YEAR: 'year',
    MULTI_YEAR: 'multi-year',
} as const;

/** A view of the calendar: 'month', 'year' or 'multi-year' */
export type NgxCalendarView = (typeof NgxCalendarView)[keyof typeof NgxCalendarView];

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
 * The min that a picker compares the given date with. A picker of dates compares the days: the day of the min
 * is valid whatever its time. A picker of times compares the times of the day: the min is on the day of the date.
 * @docs-private
 */
export function selectableMin(
    min: NgxDateTimeFields | null,
    pickerType: NgxPickerType,
    date: NgxDateTimeFields | null,
): NgxDateTimeFields | null {
    return selectableBound(min, pickerType, date, startOfDay);
}

/**
 * The max that a picker compares the given date with: the whole day of it for a picker of dates,
 * its time on the day of the date for a picker of times.
 * @docs-private
 */
export function selectableMax(
    max: NgxDateTimeFields | null,
    pickerType: NgxPickerType,
    date: NgxDateTimeFields | null,
): NgxDateTimeFields | null {
    return selectableBound(max, pickerType, date, endOfDay);
}

function selectableBound(
    bound: NgxDateTimeFields | null,
    pickerType: NgxPickerType,
    date: NgxDateTimeFields | null,
    dayEdge: (day: NgxDateTimeFields) => NgxDateTimeFields,
): NgxDateTimeFields | null {
    if (bound === null) {
        return null;
    }
    if (pickerType === 'date') {
        return dayEdge(bound);
    }
    return pickerType === 'time' && date !== null ? withTimeOf(date, bound) : bound;
}

/**
 * Whether the date can be selected: it is between the min and the max and passes the filter.
 * The filter is the code of the application: it is asked last, only for a date in the range.
 * @docs-private
 */
export function isDateSelectable(
    date: NgxDateTimeFields | null,
    filter: ((date: NgxDateTimeFields) => boolean) | null | undefined,
    min: NgxDateTimeFields | null,
    max: NgxDateTimeFields | null,
): boolean {
    return (
        date !== null &&
        (min === null || compareFields(date, min) >= 0) &&
        (max === null || compareFields(date, max) <= 0) &&
        (!filter || filter(date))
    );
}

/**
 * Whether the month of the calendar has a date that can be selected.
 * With firstDayOnly its first day is the only one to select: a picker of months gives it.
 * @docs-private
 */
export function isMonthSelectable(
    calendar: DateTimeCalendar,
    year: number,
    month: number,
    firstDayOnly: boolean,
    filter: ((date: NgxDateTimeFields) => boolean) | null | undefined,
    min: NgxDateTimeFields | null,
    max: NgxDateTimeFields | null,
): boolean {
    const first = calendar.fromCalendarDate({ year, month, date: 1 });
    const days = firstDayOnly ? 1 : calendar.getDaysInMonth(year, month);
    for (let day = 0; day < days; day++) {
        if (isDateSelectable(addDays(first, day), filter, min, max)) {
            return true;
        }
    }
    return false;
}

/**
 * The 'from' and the 'to' of a range: null for an end that is not there, as in an empty range.
 * @docs-private
 */
export function rangeEnds<D>(values: readonly (D | null)[]): [D | null, D | null] {
    const [from = null, to = null] = values;
    return [from, to];
}

/**
 * The date a picker opens at when it has no startAt: the value, the 'from' of a range, the 'to' of rangeTo.
 * @docs-private
 */
export function startDateOf<D>(
    mode: NgxSelectMode,
    value: D | null,
    values: readonly (D | null)[],
): D | null {
    return mode === 'single' ? value : (values[mode === 'rangeTo' ? 1 : 0] ?? null);
}

/**
 * The date a range picker takes the time of its 'to' from when it has no endAt: the 'to' of the range.
 * @docs-private
 */
export function endDateOf<D>(
    mode: NgxSelectMode,
    value: D | null,
    values: readonly (D | null)[],
): D | null {
    return mode === 'single' ? value : mode === 'rangeTo' ? null : (values[1] ?? null);
}

/**
 * The hour of the day in the other half of the day: 9 for 21, 21 for 9.
 * @docs-private
 */
export function hourInOtherDayPeriod(hours: number): number {
    return (hours + 12) % 24;
}

/**
 * The current date and time on the clock of the adapter.
 * @docs-private
 */
export function currentFields<T>(adapter: DateTimeAdapter<T>): NgxDateTimeFields {
    return adapter.toFields(adapter.now());
}

/**
 * The date and time as the adapter gives them back: a time that the clock skips
 * when the summer time starts becomes the one that the date of the adapter has for it.
 * @param previous The value that the user changes: the adapter keeps its form. Without it the adapter makes
 * a new value, which may lack the date or the time (the ISO 8601 strings of a kind).
 * @docs-private
 */
export function existingFields<T>(
    adapter: DateTimeAdapter<T>,
    fields: NgxDateTimeFields,
    previous: T | null = null,
): NgxDateTimeFields {
    return adapter.toFields(adapter.fromFields(fields, previous));
}

/**
 * The date of the date and time on the clock. The previous date itself when they are its ones:
 * it keeps what the fields lack, as its milliseconds.
 * @docs-private
 */
export function dateOfFields<T>(
    adapter: DateTimeAdapter<T>,
    fields: NgxDateTimeFields,
    previous: T | null,
): T {
    return previous !== null && isSameFields(adapter.toFields(previous), fields)
        ? previous
        : adapter.fromFields(fields, previous);
}

/**
 * The transform of the pickerMoment inputs of the calendar views and the timer: the current date and time for no date.
 * @docs-private
 */
export function momentInput<T>(
    adapter: DateTimeAdapter<T>,
): (value: NgxDateTimeFields | null | undefined) => NgxDateTimeFields {
    return value => value ?? currentFields(adapter);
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
    return value => adapter.deserialize(value);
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
 * The transform of a disabled input that follows another state while it is not set: undefined stays.
 * @docs-private
 */
export function optionalBooleanInput(value: unknown): boolean | undefined {
    return value === undefined ? undefined : booleanAttribute(value);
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
export function selectModeInput(mode: NgxSelectMode): NgxSelectMode {
    if (mode !== 'single' && mode !== 'range' && mode !== 'rangeFrom' && mode !== 'rangeTo') {
        throw Error('NgxDateTimeBase Error: invalid selectMode value!');
    }
    return mode;
}

/**
 * The base of ngx-date-time and ngx-date-time-inline: the inputs they share and what the container reads.
 * The inputs that have a global option take their default from it, see provideNgxDateTime.
 */
@Directive()
export abstract class NgxDateTimeBase<T> {
    /** The options of the level the picker is on */
    protected readonly options = inject(NGX_DATE_TIME_OPTIONS);

    protected readonly dateTimeAdapter = injectDateTimeAdapter<T>();

    /**
     * The calendar provided on the element of the picker or above it, the Gregorian one by default
     * @docs-private
     */
    readonly dateTimeCalendar = injectDateTimeCalendar();

    protected readonly dateTimeFormats = injectDateTimeFormats();

    /** Deserializes the value of a date input: a valid date or null */
    protected readonly toDate = dateInput(this.dateTimeAdapter);

    /** Whether to show the second's timer. Global option. */
    readonly showSecondsTimer = input(this.options.showSecondsTimer, {
        transform: booleanAttribute,
    });

    /** Whether the timer and the input have the 12-hour clock, null takes it from the locale. Global option. */
    readonly hour12Timer = input<boolean | null, unknown>(this.options.hour12Timer, {
        transform: hour12TimerInput,
    });

    /** The view that the calendar should start in. */
    readonly startView = input<NgxCalendarView>(NgxCalendarView.MONTH);

    /** Whether to show calendar weeks in the calendar. Global option. */
    readonly showCalendarWeeks = input(this.options.showCalendarWeeks, {
        transform: booleanAttribute,
    });

    /** Whether to show only the year and multi-year views. */
    readonly yearOnly = input(false, { transform: booleanAttribute });

    /** Whether to show only the multi-year view. */
    readonly multiYearOnly = input(false, { transform: booleanAttribute });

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
        transform: numberInput(this.options.timerInputDebounce),
    });

    /** The first day of week: 0 is Sunday, 6 is Saturday, null takes it from the locale. Global option. */
    readonly firstDayOfWeek = input<number | null, unknown>(this.options.firstDayOfWeek, {
        transform: firstDayOfWeekInput,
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

    readonly id = `ngx-dt-picker-${nextUniqueId++}`;

    constructor() {
        // A new value that lacks the part the picker shows loses what the user sets in it
        if (isDevMode()) {
            const warned = new Set<string>();
            effect(() => {
                const type = this.pickerType();
                const probe = this.dateTimeAdapter.toFields(
                    this.dateTimeAdapter.fromFields(PROBE_FIELDS),
                );
                const timeLost =
                    probe.hours !== PROBE_FIELDS.hours ||
                    probe.minutes !== PROBE_FIELDS.minutes ||
                    probe.seconds !== PROBE_FIELDS.seconds;
                const dateLost =
                    probe.year !== PROBE_FIELDS.year ||
                    probe.month !== PROBE_FIELDS.month ||
                    probe.date !== PROBE_FIELDS.date;
                const message =
                    type !== 'date' && timeLost
                        ? TIME_LOST
                        : type !== 'time' && dateLost
                          ? DATE_LOST
                          : null;
                if (message && !warned.has(message)) {
                    warned.add(message);
                    console.warn(message);
                }
            });
        }
        warnOfUnsupportedCalendar(this.dateTimeAdapter, this.dateTimeCalendar);
    }

    abstract readonly pickerMode: Signal<NgxPickerMode>;

    abstract readonly pickerType: Signal<NgxPickerType>;

    /** Whether the picker is disabled */
    abstract readonly isDisabled: Signal<boolean>;

    /** The selected date while the picker is open */
    abstract readonly selected: Signal<T | null>;

    /** The selected dates while the picker is open, in the range modes */
    abstract readonly selecteds: Signal<(T | null)[]>;

    abstract readonly selectMode: Signal<NgxSelectMode>;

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

    protected readonly fieldsOf = (date: T | null): NgxDateTimeFields | null =>
        date === null ? null : this.dateTimeAdapter.toFields(date);

    /**
     * The value that the picker changes: the selected one, the 'from' or the 'to' of a range, or startAt.
     * The dates that the picker makes take its form: an adapter of strings writes them as it.
     * @docs-private
     */
    readonly editedDate = computed<T | null>(() =>
        this.selectMode() === 'single'
            ? (this.selected() ?? this.startDate())
            : (this.selecteds().find(date => date !== null) ?? this.startDate() ?? this.endDate()),
    );

    /**
     * The dates of the picker as the date and time on the clock: the container, the calendar and the timer work with them.
     * @docs-private
     */
    readonly selectedFields = computed(() => this.fieldsOf(this.selected()));

    /** @docs-private */
    readonly selectedsFields = computed(() => this.selecteds().map(this.fieldsOf));

    /** @docs-private */
    readonly startFields = computed(() => this.fieldsOf(this.startDate()));

    /** @docs-private */
    readonly endFields = computed(() => this.fieldsOf(this.endDate()));

    /**
     * The min and the max as the date and time on the clock.
     * @docs-private
     */
    abstract readonly minFields: Signal<NgxDateTimeFields | null>;

    /** @docs-private */
    abstract readonly maxFields: Signal<NgxDateTimeFields | null>;

    /**
     * The min and the max that the picker compares the date with, see selectableMin().
     * @docs-private
     */
    selectableMin(date: NgxDateTimeFields | null): NgxDateTimeFields | null {
        return selectableMin(this.minFields(), this.pickerType(), date);
    }

    /** @docs-private */
    selectableMax(date: NgxDateTimeFields | null): NgxDateTimeFields | null {
        return selectableMax(this.maxFields(), this.pickerType(), date);
    }

    /** The longest range of the range modes: the 'to' is not later than the 'from' and it. Null for any range. */
    abstract readonly maxRange: Signal<NgxDateTimeDuration | null>;

    /** What the picker shows of a date and time: maxRange is measured in it */
    private readonly durationPrecision = computed<NgxDurationPrecision>(() => ({
        dayOnly: this.pickerType() === 'date',
        seconds: this.showSecondsTimer(),
    }));

    /**
     * The last 'to' of a range that starts at the 'from', null without maxRange.
     * @docs-private
     */
    latestRangeEnd(from: NgxDateTimeFields): NgxDateTimeFields | null {
        const maxRange = this.maxRange();
        return maxRange
            ? latestRangeEnd(this.dateTimeCalendar, from, maxRange, this.durationPrecision())
            : null;
    }

    /**
     * The first 'from' of a range that ends at the 'to', null without maxRange.
     * @docs-private
     */
    earliestRangeStart(to: NgxDateTimeFields): NgxDateTimeFields | null {
        const maxRange = this.maxRange();
        return maxRange
            ? earliestRangeStart(this.dateTimeCalendar, to, maxRange, this.durationPrecision())
            : null;
    }

    /**
     * The filter of the picker for the date and time on the clock.
     * @docs-private
     */
    readonly fieldsFilter = computed(() => {
        const filter = this.dateTimeFilter();
        // The date that a selection gives
        return filter
            ? (fields: NgxDateTimeFields) =>
                  filter(dateOfFields(this.dateTimeAdapter, fields, this.editedDate()))
            : null;
    });

    /**
     * The format the value is shown in: the one of the picker type, with the seconds when the timer has them.
     * The calendar that selects a month or a year shows the month or the year.
     */
    readonly formatString = computed<unknown>(() => {
        const formats = this.dateTimeFormats;
        switch (this.pickerType()) {
            case 'dateTime':
                return this.withTimer(formats.dateTimePickerInput);
            case 'date':
                if (this.multiYearOnly()) {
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
    readonly timerHour12 = computed<boolean | null>(
        () => this.hour12Timer() ?? this.dateTimeAdapter.getFormatHour12(this.formatString()),
    );

    /**
     * Whether a click on a date confirms it and closes the picker: the popup with the calendar only.
     * @docs-private
     */
    readonly confirmsOnSelect = computed(
        () => this.pickerMode() === 'popup' && this.pickerType() === 'date',
    );

    get isInSingleMode(): boolean {
        return this.selectMode() === 'single';
    }

    get isInRangeMode(): boolean {
        return this.selectMode() !== 'single';
    }

    /** Whether the date time is selectable: it passes the filter and is between the min and the max */
    dateTimeChecker(dateTime: NgxDateTimeFields | null): boolean {
        return isDateSelectable(
            dateTime,
            this.fieldsFilter(),
            this.selectableMin(dateTime),
            this.selectableMax(dateTime),
        );
    }

    /**
     * Selects the date and time picked in the container, or the 'from' and the 'to' ones.
     * A date that they do not change stays the same one.
     * @docs-private
     */
    selectFields(value: NgxDateTimeFields | (NgxDateTimeFields | null)[]): void {
        const adapter = this.dateTimeAdapter;
        if (Array.isArray(value)) {
            const previous = this.selecteds();
            // A new end takes the form of the other one, as a typed one does
            const other = previous.find(date => date !== null) ?? null;
            this.select(
                value.map((fields, index) =>
                    fields === null
                        ? null
                        : dateOfFields(adapter, fields, previous[index] ?? other),
                ),
            );
        } else {
            this.select(dateOfFields(adapter, value, this.selected()));
        }
    }

    /** Emits the year selected in the multi-year view. It is not a change of the selected date. */
    selectYear(normalizedYear: NgxDateTimeFields): void {
        this.yearSelected.emit(this.dateTimeAdapter.fromFields(normalizedYear, this.editedDate()));
    }

    /** Emits the month selected in the year view. It is not a change of the selected date. */
    selectMonth(normalizedMonth: NgxDateTimeFields): void {
        this.monthSelected.emit(
            this.dateTimeAdapter.fromFields(normalizedMonth, this.editedDate()),
        );
    }

    /** Emits the date clicked in the month view */
    selectDate(normalizedDate: NgxDateTimeFields): void {
        this.dateSelected.emit(this.dateTimeAdapter.fromFields(normalizedDate, this.editedDate()));
    }

    /** The format with the time of the timer, as the adapter writes it */
    private withTimer(format: unknown): unknown {
        return this.dateTimeAdapter.getTimerFormat(format, {
            seconds: this.showSecondsTimer(),
            hour12: this.hour12Timer(),
        });
    }
}
