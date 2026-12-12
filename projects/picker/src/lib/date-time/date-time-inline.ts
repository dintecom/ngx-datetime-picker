import {
    booleanAttribute,
    Component,
    computed,
    effect,
    forwardRef,
    input,
    output,
    signal,
    untracked,
    viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
    endDateOf,
    NgxDateTimeBase,
    NgxPickerMode,
    NgxPickerType,
    NgxSelectMode,
    selectModeInput,
    startDateOf,
} from './date-time-base';
import { NgxDateTimeContainer } from './date-time-container';
import { NgxDateTimeDuration } from './date-time-duration';

/**
 * The picker that is always shown in the page, a form control on its own.
 * Its content is NgxDateTimeContainer, without the animations of the popup.
 */
@Component({
    selector: 'ngx-date-time-inline',
    template: '<ngx-date-time-container />',
    styles: `
        :host {
            display: inline-block;
            --ngx-dt-enter-animation-duration: 0;
            --ngx-dt-leave-animation-duration: 0;
        }
    `,
    host: {
        class: 'ngx-dt-inline',
    },
    providers: [
        { provide: NgxDateTimeBase, useExisting: forwardRef(() => NgxDateTimeInline) },
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => NgxDateTimeInline),
            multi: true,
        },
    ],
    imports: [NgxDateTimeContainer],
})
export class NgxDateTimeInline<T> extends NgxDateTimeBase<T> implements ControlValueAccessor {
    private readonly container = viewChild(NgxDateTimeContainer);

    /** What the picker shows: the calendar and the timer ('dateTime'), the calendar only ('date') or the timer only ('time') */
    readonly pickerType = input<NgxPickerType>('dateTime');

    /** Whether the picker is disabled, see isDisabled for the state in use. */
    readonly disabled = input(false, { transform: booleanAttribute });

    readonly selectMode = input<NgxSelectMode, NgxSelectMode>('single', {
        transform: selectModeInput,
    });

    /** The date to open the calendar to initially, see startDate for the one in use. */
    readonly startAt = input<T | null, unknown>(null, { transform: this.toDate });

    /** The end date for range calendar, see endDate for the one in use. */
    readonly endAt = input<T | null, unknown>(null, { transform: this.toDate });

    /** A function to filter date time */
    readonly ngxDateTimeFilter = input<((date: T | null) => boolean) | null | undefined>(null);

    /** The minimum valid date. */
    readonly min = input<T | null, unknown>(null, { transform: this.toDate });

    /** The maximum valid date. */
    readonly max = input<T | null, unknown>(null, { transform: this.toDate });

    /** The longest range of the range modes: the 'to' is not later than the 'from' and it, as { days: 7 } */
    readonly maxRange = input<NgxDateTimeDuration | null>(null);

    /** The value of the single mode, see selected for the value in use. */
    readonly value = input<T | null | undefined, unknown>(undefined, {
        transform: value => (value === undefined ? undefined : this.toDate(value)),
    });

    /** The values of the range modes, see selecteds for the values in use. */
    readonly values = input<(T | null)[] | undefined, unknown[] | null | undefined>(undefined, {
        transform: values => (values === undefined ? undefined : this.toDates(values)),
    });

    /** Emits the year selected in the multi-year view. It is not a change of the selected date. */
    readonly yearSelected = output<T>();

    /** Emits the month selected in the year view. It is not a change of the selected date. */
    readonly monthSelected = output<T>();

    /** Emits the date clicked in the month view */
    readonly dateSelected = output<T>();

    /** Emits the value of the single mode when it is selected in the picker: `[(value)]` */
    readonly valueChange = output<T | null>();

    /** Emits the values of the range modes when they are selected in the picker: `[(values)]` */
    readonly valuesChange = output<(T | null)[]>();

    private readonly formDisabled = signal(false);

    /** Whether the picker is disabled: the disabled input, or the state of the form control */
    readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

    private readonly _selected = signal<T | null>(null);

    /** The value in use of the single mode */
    readonly selected = this._selected.asReadonly();

    private readonly _selecteds = signal<(T | null)[]>([]);

    /** The values in use of the range modes */
    readonly selecteds = this._selecteds.asReadonly();

    readonly pickerMode = computed<NgxPickerMode>(() => 'inline');

    readonly minDateTime = this.min;

    readonly maxDateTime = this.max;

    /** @docs-private */
    readonly minFields = computed(() => this.fieldsOf(this.min()));

    /** @docs-private */
    readonly maxFields = computed(() => this.fieldsOf(this.max()));

    readonly dateTimeFilter = computed(() => this.ngxDateTimeFilter() ?? null);

    /**
     * The date to open the calendar to initially: the startAt input,
     * otherwise the value (the 'from' one in the range modes).
     */
    readonly startDate = computed<T | null>(
        () => this.startAt() ?? startDateOf(this.selectMode(), this.selected(), this.selecteds()),
    );

    /** The end date for range calendar: the endAt input, otherwise the 'to' value */
    readonly endDate = computed<T | null>(
        () => this.endAt() ?? endDateOf(this.selectMode(), this.selected(), this.selecteds()),
    );

    private onModelChange?: (value: T | (T | null)[]) => void;
    private onModelTouched?: () => void;

    constructor() {
        super();

        // The value and values inputs set the value in use
        effect(() => {
            const value = this.value();
            if (value !== undefined) {
                untracked(() => this.setSelected(value));
            }
        });
        effect(() => {
            const values = this.values();
            if (values !== undefined) {
                untracked(() => this.setSelecteds(values));
            }
        });
    }

    writeValue(value: unknown): void {
        if (this.isInSingleMode) {
            this.setSelected(this.toDate(value));
        } else {
            this.setSelecteds(this.toDates(value));
        }
    }

    registerOnChange(fn: (value: T | (T | null)[]) => void): void {
        this.onModelChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onModelTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.formDisabled.set(isDisabled);
    }

    select(date: T | (T | null)[]): void {
        if (this.isDisabled()) {
            return;
        }

        if (Array.isArray(date)) {
            this._selecteds.set(this.toDates(date));
            this.valuesChange.emit(date);
        } else {
            this._selected.set(this.toDate(date));
            this.valueChange.emit(date);
        }
        this.onModelChange?.(date);
        this.onModelTouched?.();
    }

    /** Sets the value from the code, the calendar and the timer go to it. The container may not be there yet: it starts at the value then. */
    private setSelected(value: T | null): void {
        this._selected.set(value);
        this.container()?.setPickerMoment(this.selectedFields());
    }

    /** Sets the values from the code, the calendar and the timer go to the active one */
    private setSelecteds(values: (T | null)[]): void {
        this._selecteds.set(values);
        const container = this.container();
        container?.setPickerMoment(this.selectedsFields()[container.activeSelectedIndex()] ?? null);
    }

    /** The valid dates of the range modes: a value that is not an array is an empty range */
    private toDates(values: unknown): (T | null)[] {
        return Array.isArray(values) ? values.map(this.toDate) : [];
    }
}
