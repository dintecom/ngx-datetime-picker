import {
    booleanAttribute,
    computed,
    Directive,
    effect,
    ElementRef,
    forwardRef,
    inject,
    Injector,
    input,
    OnDestroy,
    OnInit,
    output,
    Renderer2,
    signal,
    untracked,
} from '@angular/core';
import {
    AbstractControl,
    ControlValueAccessor,
    NG_VALIDATORS,
    NG_VALUE_ACCESSOR,
    NgControl,
    ValidationErrors,
    Validator,
    ValidatorFn,
    Validators,
} from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import {
    addSeconds,
    compareFields,
    isSameFields,
    NgxDateTimeFields,
    toIsoString,
} from '../utils/date-fields';
import { injectDateTimeAdapter } from './adapters/date-time-adapter';
import { NgxDateTime } from './date-time';
import {
    adapterLocale,
    currentFields,
    dateInput,
    dateOfFields,
    NgxSelectMode,
    rangeEnds,
    selectModeInput,
} from './date-time-base';
import { NGX_DATE_TIME_OPTIONS } from './options';

/** The event of the dateTimeChange and dateTimeInput outputs of input[ngxDateTime] */
export interface NgxDateTimeInputEvent<T> {
    source: NgxDateTimeInput<T>;
    /** The value of the input: a date in the single mode, the 'from' and 'to' dates in the range modes */
    value: T | (T | null)[] | null;
    input: HTMLInputElement;
}

/**
 * The input of a picker: it shows the value as text, parses the typed text,
 * validates the value and is the form control of the picker.
 */
@Directive({
    selector: 'input[ngxDateTime]',
    exportAs: 'ngxDateTimeInput',
    host: {
        '(keydown)': 'handleKeydownOnHost($event)',
        '(blur)': 'handleBlurOnHost()',
        '(input)': 'handleInputOnHost($event)',
        '(change)': 'handleChangeOnHost()',
        '[attr.aria-haspopup]': '"dialog"',
        '[attr.aria-owns]': 'ariaOwns()',
        '[attr.min]': 'minIso8601()',
        '[attr.max]': 'maxIso8601()',
        '[disabled]': 'isDisabled()',
    },
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => NgxDateTimeInput),
            multi: true,
        },
        { provide: NG_VALIDATORS, useExisting: forwardRef(() => NgxDateTimeInput), multi: true },
    ],
})
export class NgxDateTimeInput<T> implements OnInit, OnDestroy, ControlValueAccessor, Validator {
    /** The input element, the popup of the picker is positioned at it */
    readonly elementRef = inject<ElementRef<HTMLInputElement>>(ElementRef);
    private readonly renderer = inject(Renderer2);
    private readonly options = inject(NGX_DATE_TIME_OPTIONS);
    /** @docs-private */
    readonly dateTimeAdapter = injectDateTimeAdapter<T>();
    private readonly toDate = dateInput(this.dateTimeAdapter);

    /** Range modes: whether both ends are required */
    readonly required = input(false, { transform: booleanAttribute });

    /** The picker of the input */
    readonly ngxDateTime = input.required<NgxDateTime<T>>();

    /** Whether a date can be selected */
    readonly ngxDateTimeFilter = input<((date: T | null) => boolean) | null | undefined>(null);

    /** Whether the input is disabled, see isDisabled for the state in use. */
    readonly disabled = input(false, { transform: booleanAttribute });

    /** The minimum valid date, see minDate for the one in use. */
    readonly min = input<T | null, unknown>(null, { transform: this.toDate });

    /** The maximum valid date, see maxDate for the one in use. */
    readonly max = input<T | null, unknown>(null, { transform: this.toDate });

    /** The select mode of the input and its picker */
    readonly selectMode = input<NgxSelectMode, NgxSelectMode>('single', {
        transform: selectModeInput,
    });

    /** The text between the 'from' and the 'to' in the range mode. Global option. */
    readonly rangeSeparator = input(this.options.rangeSeparator);

    /** The value of the single mode, see currentValue for the value in use. */
    readonly value = input<T | null | undefined, unknown>(undefined, {
        transform: value => (value === undefined ? undefined : this.toDate(value)),
    });

    /** The values of the range modes, see currentValues for the values in use. */
    readonly values = input<unknown[] | null | undefined>(undefined);

    /** Emits when the value is committed: the `change` event of the input, or a value confirmed in the picker */
    readonly dateTimeChange = output<NgxDateTimeInputEvent<T>>();

    /** Emits when the value changes: on typing, or a value confirmed in the picker */
    readonly dateTimeInput = output<NgxDateTimeInputEvent<T>>();

    /** Emits when the value changes, from typing or from the code. The picker follows it. */
    readonly valueChange = new Subject<T | (T | null)[] | null>();

    private readonly formDisabled = signal(false);

    /** Whether the input is disabled: the disabled input, or the state of the form control */
    readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

    private readonly _value = signal<T | null>(null);

    /** The value in use of the single mode */
    readonly currentValue = this._value.asReadonly();

    private readonly _values = signal<(T | null)[]>([]);

    /** The values in use of the range modes */
    readonly currentValues = this._values.asReadonly();

    private readonly locale = adapterLocale(this.dateTimeAdapter);

    /**
     * The first and the last date and time that the format of the input shows and reads back, from the adapter:
     * 1000–9999 for a 4-digit year. Nulls for a format that takes any year, as the one of a time.
     */
    private readonly formatRange = computed<[NgxDateTimeFields | null, NgxDateTimeFields | null]>(
        () => {
            this.locale();
            const picker = this.ngxDateTime();
            const calendar = picker.dateTimeCalendar;
            const years = this.dateTimeAdapter.getYearRange(picker.formatString(), calendar);
            return years
                ? [
                      calendar.startOfYear(years[0]),
                      addSeconds(calendar.startOfYear(years[1] + 1), -1),
                  ]
                : [null, null];
        },
    );

    /** The value in use: the dates that the input makes of the bounds of the format take its form */
    private readonly editedValue = computed(
        () => this.currentValue() ?? this.currentValues().find(date => date !== null) ?? null,
    );

    /**
     * The minimum valid date and time on the clock: the first one the format of the input shows and reads back,
     * or the min input when it is after that one. The min only narrows what the format takes.
     * They stay the date and time on the clock: a date of the adapter may lack a part of them.
     * @docs-private
     */
    readonly minFields = computed(() => {
        const min = this.min();
        const [first] = this.formatRange();
        const fields = min === null ? null : this.dateTimeAdapter.toFields(min);
        return first !== null && (fields === null || compareFields(fields, first) < 0)
            ? first
            : fields;
    });

    /**
     * The maximum valid date and time on the clock: the last one the format of the input shows and reads back,
     * or the max input when it is before that one.
     * @docs-private
     */
    readonly maxFields = computed(() => {
        const max = this.max();
        const [, last] = this.formatRange();
        const fields = max === null ? null : this.dateTimeAdapter.toFields(max);
        return last !== null && (fields === null || compareFields(fields, last) > 0)
            ? last
            : fields;
    });

    /** The minimum valid date: the min input, or the first date that the format of the input shows and reads back */
    readonly minDate = computed(() => this.boundDate(this.min(), this.minFields()));

    /** The maximum valid date: the max input, or the last date that the format of the input shows and reads back */
    readonly maxDate = computed(() => this.boundDate(this.max(), this.maxFields()));

    protected readonly ariaOwns = computed(() => {
        const picker = this.ngxDateTime();
        return picker.isOpen() ? picker.id : null;
    });

    protected readonly minIso8601 = computed(() => {
        const min = this.minFields();
        return min === null ? null : toIsoString(min);
    });

    protected readonly maxIso8601 = computed(() => {
        const max = this.maxFields();
        return max === null ? null : toIsoString(max);
    });

    private dtPickerSub: Subscription = Subscription.EMPTY;

    /** The picker the input is registered in */
    private registeredPicker?: NgxDateTime<T>;

    private lastValueValid = true;

    private onModelChange?: (value: T | (T | null)[] | null) => void;

    private readonly injector = inject(Injector);

    /** The form control the input follows, see followControl */
    private followedControl: AbstractControl | null = null;
    private controlSub: Subscription = Subscription.EMPTY;

    /** The last value of the control the input knows: the one the control wrote or the input sent */
    private lastModelValue: unknown;
    private onModelTouched?: () => void;
    private validatorOnChange?: () => void;

    private parseValidator: ValidatorFn = (): ValidationErrors | null => {
        const text = this.elementRef.nativeElement.value;
        if (!text) {
            return null;
        }

        return this.lastValueValid ? null : { ngxDateTimeParse: { text } };
    };

    /** The value, or the 'from' of a range that has both ends, is not before the min */
    private minValidator: ValidatorFn = control => {
        const min = this.minFields();
        const dates = this.controlDates(control);
        const [from, to = from] = dates;
        return min === null ||
            from === null ||
            to === null ||
            compareFields(min, this.dateTimeAdapter.toFields(from)) <= 0
            ? null
            : { ngxDateTimeMin: { min: this.minDate(), actual: dates.length > 1 ? dates : from } };
    };

    /** The value, or the 'to' of a range that has both ends, is not after the max */
    private maxValidator: ValidatorFn = control => {
        const max = this.maxFields();
        const dates = this.controlDates(control);
        const [from, to = from] = dates;
        return max === null ||
            from === null ||
            to === null ||
            compareFields(max, this.dateTimeAdapter.toFields(to)) >= 0
            ? null
            : { ngxDateTimeMax: { max: this.maxDate(), actual: dates.length > 1 ? dates : to } };
    };

    /** Single mode: the date passes the filter */
    private filterValidator: ValidatorFn = control => {
        if (this.selectMode() !== 'single') {
            return null;
        }
        const filter = this.ngxDateTimeFilter();
        const controlValue = this.toDate(control.value);
        return !filter || controlValue === null || filter(controlValue)
            ? null
            : { ngxDateTimeFilter: true };
    };

    /** Range modes: the 'from' is not after the 'to' */
    private rangeValidator: ValidatorFn = control => {
        const [from, to = from] = this.controlDates(control);
        return from === null || to === null || this.compare(from, to) <= 0
            ? null
            : { ngxDateTimeRange: true };
    };

    /** Range modes with required: both the 'from' and the 'to' are there */
    private requiredRangeValidator: ValidatorFn = control => {
        if (this.selectMode() === 'single' || !control.value || !this.required()) {
            return null;
        }
        const dates = this.controlDates(control);
        return dates.includes(null) ? { ngxRequiredDateTimeRange: dates } : null;
    };

    // Validators.compose gives null only for no validators
    private validator = Validators.compose([
        this.parseValidator,
        this.minValidator,
        this.maxValidator,
        this.filterValidator,
        this.rangeValidator,
        this.requiredRangeValidator,
    ]) as ValidatorFn;

    constructor() {
        // The value and values inputs set the value in use
        effect(() => {
            const value = this.value();
            if (value !== undefined) {
                untracked(() => this.setValue(value));
            }
        });
        effect(() => {
            const values = this.values();
            if (values !== undefined) {
                untracked(() => this.setValues(values));
            }
        });

        // The text follows the format and the calendar of the picker: its type, its seconds, the locale
        effect(() => {
            const picker = this.ngxDateTime();
            picker.formatString();
            void picker.dateTimeCalendar.id;
            this.locale();
            untracked(() => this.formatNativeInputValue());
        });

        // The validators read these inputs. The form validates a new control itself:
        // a validation of the first values would only make it emit its value once more.
        let validated = false;
        effect(() => {
            this.required();
            this.minFields();
            this.maxFields();
            this.ngxDateTimeFilter();
            this.selectMode();
            if (validated) {
                untracked(() => this.validatorOnChange?.());
            }
            validated = true;
        });

        // Native input elements blur when they turn disabled. Blur it here, so it does not
        // trigger a change detection that throws a changed after checked error
        effect(() => {
            const element = this.elementRef.nativeElement;
            // The `blur` method is undefined during SSR
            if (this.isDisabled() && element.blur) {
                untracked(() => element.blur());
            }
        });
    }

    ngOnInit(): void {
        const picker = this.ngxDateTime();
        picker.registerInput(this);
        this.registeredPicker = picker;

        // A value confirmed in the picker
        this.dtPickerSub = picker.confirmSelectedChange.subscribe(selecteds => {
            if (Array.isArray(selecteds)) {
                this.setValues(selecteds);
            } else {
                this.setValue(selecteds);
            }

            this.sendModelValue(selecteds);
            this.onModelTouched?.();
            this.dateTimeChange.emit(this.createEvent(selecteds));
            this.dateTimeInput.emit(this.createEvent(selecteds));
        });
    }

    ngOnDestroy(): void {
        this.dtPickerSub.unsubscribe();
        this.controlSub.unsubscribe();
        this.registeredPicker?.unregisterInput(this);
        this.valueChange.complete();
    }

    writeValue(value: unknown): void {
        this.lastModelValue = value;
        this.followControl();
        if (this.selectMode() === 'single') {
            this.setValue(value);
        } else {
            this.setValues(value);
        }
    }

    /** Sends the value of the input to its form control */
    private sendModelValue(value: T | (T | null)[] | null): void {
        this.lastModelValue = value;
        this.onModelChange?.(value);
    }

    /**
     * The 'from' and the 'to' of one range are two inputs on one form control, in the rangeFrom and the
     * rangeTo modes. The control does not write the value one of them sends to the other one: the input
     * takes it from the values of the control, so its picker keeps the other end.
     * The control writes its first value to the input, and again when the input gets another control.
     */
    private followControl(): void {
        const control = this.injector.get(NgControl, null, { self: true, optional: true })?.control;
        if (!control || control === this.followedControl) {
            return;
        }
        this.followedControl = control;
        this.controlSub.unsubscribe();
        this.controlSub = control.valueChanges.subscribe(value => {
            const mode = this.selectMode();
            if (value !== this.lastModelValue && (mode === 'rangeFrom' || mode === 'rangeTo')) {
                this.writeValue(value);
            }
        });
    }

    registerOnChange(fn: (value: T | (T | null)[] | null) => void): void {
        this.onModelChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onModelTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.formDisabled.set(isDisabled);
    }

    validate(control: AbstractControl): ValidationErrors | null {
        return this.validator(control);
    }

    registerOnValidatorChange(fn: () => void): void {
        this.validatorOnChange = fn;
    }

    /** Alt + the down arrow opens the picker */
    protected handleKeydownOnHost(event: KeyboardEvent): void {
        if (event.altKey && event.key === 'ArrowDown') {
            this.ngxDateTime().open();
            event.preventDefault();
        }
    }

    protected handleBlurOnHost(): void {
        this.onModelTouched?.();
    }

    protected handleInputOnHost(event: Event): void {
        const value = (event.target as HTMLInputElement).value;
        const selectMode = this.selectMode();
        const wasValid = this.lastValueValid;
        const changed =
            selectMode === 'single'
                ? this.changeInputInSingleMode(value)
                : selectMode === 'range'
                  ? this.changeInputInRangeMode(value)
                  : this.changeInputInRangeFromToMode(value);
        // The model change validates the control. Without it, the parse error needs a validation of its own:
        // when it comes, goes, or has another text
        if (!changed && !(wasValid && this.lastValueValid)) {
            this.validatorOnChange?.();
        }
    }

    protected handleChangeOnHost(): void {
        this.dateTimeChange.emit(
            this.createEvent(this.selectMode() === 'single' ? this._value() : this._values()),
        );
    }

    /** Writes the value as text into the input element */
    private formatNativeInputValue(): void {
        const adapter = this.dateTimeAdapter;
        const picker = this.ngxDateTime();
        const formatString = picker.formatString();
        const format = (date: T | null) =>
            date === null
                ? ''
                : adapter.format(adapter.toFields(date), formatString, picker.dateTimeCalendar);
        const [from, to] = this.rangeEnds().map(format);
        const text = {
            single: format(this._value()),
            range: from || to ? `${from} ${this.rangeSeparator()} ${to}` : '',
            rangeFrom: from,
            rangeTo: to,
        }[this.selectMode()];

        this.renderer.setProperty(this.elementRef.nativeElement, 'value', text);
    }

    /** Set the value of the single mode from the code: the value input, the form or the picker */
    private setValue(value: unknown): void {
        const date = this.toDate(value);
        // A value that is not a date is no date: the input is empty
        this.lastValueValid =
            date !== null || value === null || value === undefined || value === '';
        const oldDate = this._value();
        this._value.set(date);
        this.formatNativeInputValue();

        if (oldDate === null || date === null || this.compare(oldDate, date) !== 0) {
            this.valueChange.next(date);
        }
    }

    /** Set the values of the range modes from the code: the values input, the form or the picker */
    private setValues(values: unknown): void {
        // The values are valid dates or null: there is no text that is not a date.
        // A value that is not an array is an empty range
        this._values.set(Array.isArray(values) ? values.map(this.toDate) : []);
        this.lastValueValid = true;

        this.formatNativeInputValue();
        this.valueChange.next(this._values());
    }

    private createEvent(value: T | (T | null)[] | null): NgxDateTimeInputEvent<T> {
        return { source: this, value, input: this.elementRef.nativeElement };
    }

    /**
     * Reads the typed text with the adapter, by the format the input shows the value in: the date, or null.
     * The text is valid when it is a date or empty.
     * @param current the value the text replaces, a typed time takes its date
     */
    private parseInputText(text: string, current: T | null): { date: T | null; valid: boolean } {
        if (!text) {
            return { date: null, valid: true };
        }

        const adapter = this.dateTimeAdapter;
        const base = current === null ? currentFields(adapter) : adapter.toFields(current);
        const picker = this.ngxDateTime();
        const fields = adapter.parse(text, picker.formatString(), base, picker.dateTimeCalendar);
        return fields
            ? { date: dateOfFields(adapter, fields, current), valid: true }
            : { date: null, valid: false };
    }

    /**
     * Split the text of range mode into the 'from' and the 'to' texts.
     * A date may have the separator in it (13-2-2026 - 14-2-2026), so the text is split at
     * the separator with whitespace around it, as the input writes it. Without such one,
     * at the middle separator, since both dates have the same number of them inside.
     */
    private splitRangeText(text: string): [string, string] {
        const separator = this.rangeSeparator();
        const indexes: number[] = [];
        if (separator) {
            for (
                let index = text.indexOf(separator);
                index >= 0;
                index = text.indexOf(separator, index + separator.length)
            ) {
                indexes.push(index);
            }
        }

        const isBlank = (char: string | undefined) => !char || !char.trim();
        const isSpaced = (index: number) =>
            isBlank(text[index - 1]) && isBlank(text[index + separator.length]);
        const splitAt =
            indexes.find(isSpaced) ??
            // An even number of separators: they all are inside the 'from' date
            (indexes.length % 2 ? indexes[(indexes.length - 1) / 2] : undefined);

        return splitAt === undefined
            ? [text.trim(), '']
            : [text.slice(0, splitAt).trim(), text.slice(splitAt + separator.length).trim()];
    }

    /** Returns whether the model got the value */
    private changeInputInSingleMode(inputValue: string): boolean {
        const { date: result, valid } = this.parseInputText(inputValue.trim(), this._value());
        this.lastValueValid = valid;

        // The same date is not emitted again. A text that gives no date is: the model gets null
        if (result !== null && this.isSameValue(result, this._value())) {
            return false;
        }
        return this.changeTypedValue(result);
    }

    /** Returns whether the model got the value */
    private changeInputInRangeFromToMode(inputValue: string): boolean {
        const selectMode = this.selectMode();
        const [from, to] = this.rangeEnds();
        const originalValue = selectMode === 'rangeFrom' ? from : to;

        const { date: result, valid } = this.parseInputText(inputValue.trim(), originalValue);
        this.lastValueValid = valid;

        // The same date is not emitted again
        if (result !== null && this.isSameValue(result, originalValue)) {
            return false;
        }
        return this.changeTypedValue(selectMode === 'rangeFrom' ? [result, to] : [from, result]);
    }

    /** Returns whether the model got the values */
    private changeInputInRangeMode(inputValue: string): boolean {
        const [fromString, toString] = this.splitRangeText(inputValue);
        const [oldFrom, oldTo] = this.rangeEnds();

        const { date: from, valid: fromValid } = this.parseInputText(fromString, oldFrom);
        const { date: to, valid: toValid } = this.parseInputText(toString, oldTo);
        this.lastValueValid = fromValid && toValid;

        // The same dates are not emitted again. A text that gives no dates is: the model gets nulls
        if (
            this.isSameValue(from, oldFrom) &&
            this.isSameValue(to, oldTo) &&
            (from !== null || to !== null)
        ) {
            return false;
        }
        return this.changeTypedValue([from, to]);
    }

    /** The typed value goes to the picker, to the model and to dateTimeInput. Returns true: the model got it */
    private changeTypedValue(value: T | (T | null)[] | null): true {
        if (Array.isArray(value)) {
            this._values.set(value);
        } else {
            this._value.set(value);
        }
        this.valueChange.next(value);
        this.sendModelValue(value);
        this.dateTimeInput.emit(this.createEvent(value));
        return true;
    }

    /**
     * The dates of the control: the value in the single mode, the 'from' and the 'to' in the range modes.
     * A value of the range modes that is not an array is an empty range.
     * The validators take the date of the single mode as both ends: `[from, to = from]`.
     */
    private controlDates(control: AbstractControl): (T | null)[] {
        const value: unknown = control.value;
        if (this.selectMode() === 'single') {
            return [this.toDate(value)];
        }
        return Array.isArray(value) ? [this.toDate(value[0]), this.toDate(value[1])] : [null, null];
    }

    /** The bound as a date: the min or the max input itself, otherwise a date of the format bound in the form of the value */
    private boundDate(input: T | null, fields: NgxDateTimeFields | null): T | null {
        if (
            fields === null ||
            (input !== null && isSameFields(this.dateTimeAdapter.toFields(input), fields))
        ) {
            return input;
        }
        return this.dateTimeAdapter.fromFields(fields, this.editedValue());
    }

    private isSameValue(first: T | null, second: T | null): boolean {
        const fieldsOf = (date: T | null) =>
            date === null ? null : this.dateTimeAdapter.toFields(date);
        return isSameFields(fieldsOf(first), fieldsOf(second));
    }

    /** Compares the dates by their date and time on the clock: 1 if the first is after the second, -1 if before */
    private compare(first: T, second: T): number {
        return compareFields(
            this.dateTimeAdapter.toFields(first),
            this.dateTimeAdapter.toFields(second),
        );
    }

    /** The 'from' and the 'to' of the range modes: null for an end that is not there, as in an empty range */
    private rangeEnds(): [T | null, T | null] {
        return rangeEnds(this._values());
    }
}
