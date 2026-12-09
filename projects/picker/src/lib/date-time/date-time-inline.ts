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
    viewChild
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
    OwlDateTimeBase,
    PickerMode,
    PickerType,
    SelectMode,
    selectModeInput
} from './date-time-base';
import { OwlDateTimeContainer } from './date-time-container';

/**
 * The picker that is always shown in the page, a form control on its own.
 * Its content is OwlDateTimeContainer, without the animations of the popup.
 */
@Component({
    selector: 'owl-date-time-inline',
    template: '<owl-date-time-container />',
    styles: `
        :host {
            --container-enter-animation-duration: 0;
            --container-leave-animation-duration: 0;
        }
    `,
    host: {
        class: 'owl-dt-inline'
    },
    providers: [
        { provide: OwlDateTimeBase, useExisting: forwardRef(() => OwlDateTimeInline) },
        { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OwlDateTimeInline), multi: true }
    ],
    imports: [OwlDateTimeContainer]
})
export class OwlDateTimeInline<T> extends OwlDateTimeBase<T> implements ControlValueAccessor {
    private readonly container = viewChild(OwlDateTimeContainer);

    /** What the picker shows: 'both' the calendar and the timer, the 'calendar' only or the 'timer' only */
    readonly pickerType = input<PickerType>('both');

    /** Whether the picker is disabled, see isDisabled for the state in use. */
    readonly disabled = input(false, { transform: booleanAttribute });

    readonly selectMode = input<SelectMode, SelectMode>('single', { transform: selectModeInput });

    /** The date to open the calendar to initially, see startDate for the one in use. */
    readonly startAt = input<T | null, unknown>(null, { transform: this.toDate });

    /** The end date for range calendar, see endDate for the one in use. */
    readonly endAt = input<T | null, unknown>(null, { transform: this.toDate });

    /** A function to filter date time */
    readonly owlDateTimeFilter = input<((date: T | null) => boolean) | null | undefined>(null);

    /** The minimum valid date. */
    readonly min = input<T | null, unknown>(null, { transform: this.toDate });

    /** The maximum valid date. */
    readonly max = input<T | null, unknown>(null, { transform: this.toDate });

    /** The value of the single mode, see selected for the value in use. */
    readonly value = input<T | null | undefined, unknown>(undefined, {
        transform: value => (value === undefined ? undefined : this.toDate(value))
    });

    /** The values of the range modes, see selecteds for the values in use. */
    readonly values = input<(T | null)[] | undefined, unknown[] | null | undefined>(undefined, {
        transform: values => (values === undefined ? undefined : this.toDates(values))
    });

    /** Emits the year selected in the multi-year view. It is not a change of the selected date. */
    readonly yearSelected = output<T>();

    /** Emits the month selected in the year view. It is not a change of the selected date. */
    readonly monthSelected = output<T>();

    /** Emits the date clicked in the month view */
    readonly dateSelected = output<T>();

    private readonly formDisabled = signal(false);

    /** Whether the picker is disabled: the disabled input, or the state of the form control */
    readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

    private readonly _selected = signal<T | null>(null);

    /** The value in use of the single mode */
    readonly selected = this._selected.asReadonly();

    private readonly _selecteds = signal<(T | null)[]>([]);

    /** The values in use of the range modes */
    readonly selecteds = this._selecteds.asReadonly();

    readonly pickerMode = computed<PickerMode>(() => 'inline');

    readonly isOpen = computed(() => true);

    readonly minDateTime = computed(() => this.min());

    readonly maxDateTime = computed(() => this.max());

    readonly dateTimeFilter = computed(() => this.owlDateTimeFilter() ?? null);

    /**
     * The date to open the calendar to initially: the startAt input,
     * otherwise the value (the 'from' one in the range modes).
     */
    readonly startDate = computed<T | null>(() => {
        const startAt = this.startAt();
        if (startAt !== null) {
            return startAt;
        }
        switch (this.selectMode()) {
            case 'single':
                return this.selected();
            case 'range':
            case 'rangeFrom':
                return this.selecteds()[0] ?? null;
            case 'rangeTo':
                return this.selecteds()[1] ?? null;
        }
    });

    /** The end date for range calendar: the endAt input, otherwise the 'to' value */
    readonly endDate = computed<T | null>(() => {
        const endAt = this.endAt();
        if (endAt !== null) {
            return endAt;
        }
        switch (this.selectMode()) {
            case 'single':
                return this.selected();
            case 'range':
            case 'rangeFrom':
                return this.selecteds()[1] ?? null;
            default:
                return null;
        }
    });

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
            this.setSelecteds(this.toDates(value as unknown[] | null));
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
        } else {
            this._selected.set(this.toDate(date));
        }
        this.onModelChange?.(date);
        this.onModelTouched?.();
    }

    /** Sets the value from the code, the calendar and the timer go to it. The container may not be there yet: it starts at the value then. */
    private setSelected(value: T | null): void {
        this._selected.set(value);
        this.container()?.setPickerMoment(value);
    }

    /** Sets the values from the code, the calendar and the timer go to the active one */
    private setSelecteds(values: (T | null)[]): void {
        this._selecteds.set(values);
        const container = this.container();
        container?.setPickerMoment(values[container.activeSelectedIndex()] ?? null);
    }

    /** The valid dates of the range modes, copied so the picker does not change the given ones */
    private toDates(values: unknown[] | null | undefined): (T | null)[] {
        return (values ?? []).map(value => {
            const date = this.toDate(value);
            return date === null ? null : this.dateTimeAdapter.clone(date);
        });
    }
}
