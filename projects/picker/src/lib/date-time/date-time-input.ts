import {
    booleanAttribute,
    computed,
    Directive,
    effect,
    ElementRef,
    forwardRef,
    inject,
    input,
    OnDestroy,
    OnInit,
    output,
    Renderer2,
    signal,
    untracked
} from '@angular/core';
import {
    AbstractControl,
    ControlValueAccessor,
    NG_VALIDATORS,
    NG_VALUE_ACCESSOR,
    ValidationErrors,
    Validator,
    ValidatorFn,
    Validators
} from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { OwlDateTime } from './date-time';
import { injectDateTimeAdapter } from './adapter/date-time-adapter';
import { injectDateTimeFormats } from './adapter/date-time-format';
import { adapterLocale, dateInput, SelectMode, selectModeInput } from './date-time-base';
import { OWL_DATE_TIME_OPTIONS } from './options';

/** The event of the dateTimeChange and dateTimeInput outputs of input[owlDateTime] */
export interface OwlDateTimeInputEvent<T> {
    source: OwlDateTimeInput<T>;
    /** The value of the input: a date in the single mode, the 'from' and 'to' dates in the range modes */
    value: T | (T | null)[] | null;
    input: HTMLInputElement;
}

/**
 * The input of a picker: it shows the value as text, parses the typed text,
 * validates the value and is the form control of the picker.
 */
@Directive({
    selector: 'input[owlDateTime]',
    exportAs: 'owlDateTimeInput',
    host: {
        '(keydown)': 'handleKeydownOnHost($event)',
        '(blur)': 'handleBlurOnHost()',
        '(input)': 'handleInputOnHost($event)',
        '(change)': 'handleChangeOnHost()',
        '[attr.aria-haspopup]': 'true',
        '[attr.aria-owns]': 'ariaOwns()',
        '[attr.min]': 'minIso8601()',
        '[attr.max]': 'maxIso8601()',
        '[disabled]': 'isDisabled()'
    },
    providers: [
        { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OwlDateTimeInput), multi: true },
        { provide: NG_VALIDATORS, useExisting: forwardRef(() => OwlDateTimeInput), multi: true }
    ]
})
export class OwlDateTimeInput<T> implements OnInit, OnDestroy, ControlValueAccessor, Validator {
    /** The input element, the popup of the picker is positioned at it */
    readonly elementRef = inject<ElementRef<HTMLInputElement>>(ElementRef);
    private readonly renderer = inject(Renderer2);
    private readonly options = inject(OWL_DATE_TIME_OPTIONS);
    private readonly dateTimeAdapter = injectDateTimeAdapter<T>();
    private readonly dateTimeFormats = injectDateTimeFormats();
    private readonly toDate = dateInput(this.dateTimeAdapter);

    /** Required flag to be used for range of [null, null] */
    readonly required = input(false, { transform: booleanAttribute });

    /** The date time picker that this input is associated with. */
    readonly owlDateTime = input.required<OwlDateTime<T>>();

    /** A function to filter date time */
    readonly owlDateTimeFilter = input<((date: T | null) => boolean) | null | undefined>(null);

    /** Whether the input is disabled, see isDisabled for the state in use. */
    readonly disabled = input(false, { transform: booleanAttribute });

    /** The minimum valid date, see minDate for the one in use. */
    readonly min = input<T | null, unknown>(null, { transform: this.toDate });

    /** The maximum valid date, see maxDate for the one in use. */
    readonly max = input<T | null, unknown>(null, { transform: this.toDate });

    /**
     * Whether the typed text is parsed by the display format of the picker (adapter parseStrict).
     * Any other text gets the owlDateTimeParse error, and the model gets null.
     * Also limits min and max to 4-digit years, the ones the format can be typed with. Global option.
     */
    readonly strictFormat = input(this.options.strictFormat, { transform: booleanAttribute });

    /** The picker's select mode */
    readonly selectMode = input<SelectMode, SelectMode>('single', { transform: selectModeInput });

    /** The text to separate the 'from' and 'to' in input value. Global option. */
    readonly rangeSeparator = input(this.options.rangeSeparator);

    /** The value of the single mode, see currentValue for the value in use. */
    readonly value = input<T | null | undefined, unknown>(undefined, {
        transform: value => (value === undefined ? undefined : this.dateTimeAdapter.deserialize(value))
    });

    /** The values of the range modes, see currentValues for the values in use. */
    readonly values = input<unknown[] | null | undefined>(undefined);

    /** Emits when the value is committed: the `change` event of the input, or a value confirmed in the picker */
    readonly dateTimeChange = output<OwlDateTimeInputEvent<T>>();

    /** Emits when the value changes: on typing, or a value confirmed in the picker */
    readonly dateTimeInput = output<OwlDateTimeInputEvent<T>>();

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

    /**
     * The minimum and maximum dates of strictFormat: the format has a 4-digit year from 1000 to 9999.
     * The picker must not give a date that cannot be typed, and a typed date out of them is not parsed.
     */
    private readonly strictMin = this.dateTimeAdapter.createDate(1000, 0, 1, 0, 0, 0);
    private readonly strictMax = this.dateTimeAdapter.createDate(9999, 11, 31, 23, 59, 59);

    /** The minimum valid date: the min input, with strictFormat year 1000 by default. */
    readonly minDate = computed(() => this.min() ?? (this.strictFormat() ? this.strictMin : null));

    /** The maximum valid date: the max input, with strictFormat year 9999 by default. */
    readonly maxDate = computed(() => this.max() ?? (this.strictFormat() ? this.strictMax : null));

    readonly ariaOwns = computed(() => {
        const picker = this.owlDateTime();
        return picker.isOpen() ? picker.id : null;
    });

    readonly minIso8601 = computed(() => {
        const min = this.minDate();
        return min ? this.dateTimeAdapter.toIso8601(min) : null;
    });

    readonly maxIso8601 = computed(() => {
        const max = this.maxDate();
        return max ? this.dateTimeAdapter.toIso8601(max) : null;
    });

    /** The date-time-picker that this input is associated with. */
    get dtPicker(): OwlDateTime<T> {
        return this.owlDateTime();
    }

    get isInSingleMode(): boolean {
        return this.selectMode() === 'single';
    }

    get isInRangeMode(): boolean {
        return this.selectMode() !== 'single';
    }

    private dtPickerSub: Subscription = Subscription.EMPTY;

    private lastValueValid = true;

    private onModelChange?: (value: T | (T | null)[] | null) => void;
    private onModelTouched?: () => void;
    private validatorOnChange?: () => void;

    private parseValidator: ValidatorFn = (): ValidationErrors | null => {
        const text = this.elementRef.nativeElement.value;
        if (!text) {
            return null;
        }

        return this.lastValueValid ? null : { owlDateTimeParse: { text } };
    }

    private minValidator: ValidatorFn = (
        control: AbstractControl
    ): ValidationErrors | null => {
        const min = this.minDate();
        if (this.isInSingleMode) {
            const controlValue = this.toDate(control.value);
            return !min ||
                !controlValue ||
                this.dateTimeAdapter.compare(min, controlValue) <= 0
                ? null
                : { owlDateTimeMin: { min, actual: controlValue } };
        } else if (this.isInRangeMode && control.value) {
            const controlValueFrom = this.toDate(control.value[0]);
            const controlValueTo = this.toDate(control.value[1]);
            return !min ||
                !controlValueFrom ||
                !controlValueTo ||
                this.dateTimeAdapter.compare(min, controlValueFrom) <= 0
                ? null
                : {
                      owlDateTimeMin: {
                          min,
                          actual: [controlValueFrom, controlValueTo]
                      }
                  };
        }
        return null;
    }

    private maxValidator: ValidatorFn = (
        control: AbstractControl
    ): ValidationErrors | null => {
        const max = this.maxDate();
        if (this.isInSingleMode) {
            const controlValue = this.toDate(control.value);
            return !max ||
                !controlValue ||
                this.dateTimeAdapter.compare(max, controlValue) >= 0
                ? null
                : { owlDateTimeMax: { max, actual: controlValue } };
        } else if (this.isInRangeMode && control.value) {
            const controlValueFrom = this.toDate(control.value[0]);
            const controlValueTo = this.toDate(control.value[1]);
            return !max ||
                !controlValueFrom ||
                !controlValueTo ||
                this.dateTimeAdapter.compare(max, controlValueTo) >= 0
                ? null
                : {
                      owlDateTimeMax: {
                          max,
                          actual: [controlValueFrom, controlValueTo]
                      }
                  };
        }
        return null;
    }

    private filterValidator: ValidatorFn = (
        control: AbstractControl
    ): ValidationErrors | null => {
        const filter = this.owlDateTimeFilter();
        const controlValue = this.toDate(control.value);
        return !filter || !controlValue || filter(controlValue)
            ? null
            : { owlDateTimeFilter: true };
    }

    /**
     * The form control validator for the range.
     * Check whether the 'before' value is before the 'to' value
     */
    private rangeValidator: ValidatorFn = (
        control: AbstractControl
    ): ValidationErrors | null => {
        if (this.isInSingleMode || !control.value) {
            return null;
        }

        const controlValueFrom = this.toDate(control.value[0]);
        const controlValueTo = this.toDate(control.value[1]);

        return !controlValueFrom ||
            !controlValueTo ||
            this.dateTimeAdapter.compare(controlValueFrom, controlValueTo) <= 0
            ? null
            : { owlDateTimeRange: true };
    }

    /**
     * The form control validator for the range when required.
     * Check whether the 'before' and 'to' values are present
     */
    private requiredRangeValidator: ValidatorFn = (
        control: AbstractControl
    ): ValidationErrors | null => {
        if (this.isInSingleMode || !control.value || !this.required()) {
            return null;
        }

        const controlValueFrom = this.toDate(control.value[0]);
        const controlValueTo = this.toDate(control.value[1]);

        return !controlValueFrom ||
            !controlValueTo
            ? { owlRequiredDateTimeRange: [controlValueFrom, controlValueTo] }
            : null;
    }

    private validator: ValidatorFn | null = Validators.compose([
        this.parseValidator,
        this.minValidator,
        this.maxValidator,
        this.filterValidator,
        this.rangeValidator,
        this.requiredRangeValidator
    ]);

    constructor() {
        const locale = adapterLocale(this.dateTimeAdapter);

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

        // The text follows the format: the type of the picker, its seconds and the locale
        effect(() => {
            this.owlDateTime().formatString();
            locale();
            untracked(() => this.formatNativeInputValue());
        });

        // The validators read these inputs
        effect(() => {
            this.required();
            this.minDate();
            this.maxDate();
            this.owlDateTimeFilter();
            this.selectMode();
            untracked(() => this.validatorOnChange?.());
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
        const picker = this.owlDateTime();
        picker.registerInput(this);

        // A value confirmed in the picker
        this.dtPickerSub = picker.confirmSelectedChange.subscribe(selecteds => {
            if (Array.isArray(selecteds)) {
                this.setValues(selecteds);
            } else {
                this.setValue(selecteds);
            }

            this.onModelChange?.(selecteds);
            this.onModelTouched?.();
            this.dateTimeChange.emit(this.createEvent(selecteds));
            this.dateTimeInput.emit(this.createEvent(selecteds));
        });
    }

    ngOnDestroy(): void {
        this.dtPickerSub.unsubscribe();
        this.valueChange.complete();
    }

    writeValue(value: unknown): void {
        if (this.isInSingleMode) {
            this.setValue(value);
        } else {
            this.setValues(value as unknown[] | null);
        }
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
        return this.validator ? this.validator(control) : null;
    }

    registerOnValidatorChange(fn: () => void): void {
        this.validatorOnChange = fn;
    }

    /** Alt + the down arrow opens the picker */
    protected handleKeydownOnHost(event: KeyboardEvent): void {
        if (event.altKey && event.key === 'ArrowDown') {
            this.dtPicker.open();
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
        const changed = selectMode === 'single'
            ? this.changeInputInSingleMode(value)
            : selectMode === 'range'
                ? this.changeInputInRangeMode(value)
                : this.changeInputInRangeFromToMode(value);
        // The model change validates the control: without it, the parse error needs a validation of its own
        if (!changed && this.lastValueValid !== wasValid) {
            this.validatorOnChange?.();
        }
    }

    protected handleChangeOnHost(): void {
        this.dateTimeChange.emit(this.createEvent(this.isInSingleMode ? this._value() : this._values()));
    }

    /** Writes the value as text into the input element */
    formatNativeInputValue(): void {
        const formatString = this.dtPicker.formatString();
        const format = (date: T | null) => (date ? this.dateTimeAdapter.format(date, formatString) : '');
        let text: string | null = '';

        if (this.isInSingleMode) {
            text = format(this._value());
        } else {
            const values = this._values();
            if (values.length > 0) {
                const fromFormatted = format(values[0]);
                const toFormatted = format(values[1]);

                switch (this.selectMode()) {
                    case 'range':
                        text = !fromFormatted && !toFormatted
                            ? null
                            : fromFormatted + ' ' + this.rangeSeparator() + ' ' + toFormatted;
                        break;
                    case 'rangeFrom':
                        text = fromFormatted;
                        break;
                    case 'rangeTo':
                        text = toFormatted;
                        break;
                }
            }
        }

        this.renderer.setProperty(this.elementRef.nativeElement, 'value', text);
    }

    /** Set the value of the single mode from the code: the value input, the form or the picker */
    private setValue(value: unknown): void {
        const date = this.dateTimeAdapter.deserialize(value);
        this.lastValueValid = !date || this.dateTimeAdapter.isValid(date);
        const validDate = this.dateTimeAdapter.getValidDateOrNull(date);
        const oldDate = this._value();
        this._value.set(validDate);
        this.formatNativeInputValue();

        if (!this.dateTimeAdapter.isEqual(oldDate, validDate)) {
            this.valueChange.next(validDate);
        }
    }

    /** Set the values of the range modes from the code: the values input, the form or the picker */
    private setValues(values: unknown[] | null | undefined): void {
        if (values && values.length > 0) {
            const dates = values.map(v => this.toDate(v));
            this._values.set(dates);
            this.lastValueValid =
                (!dates[0] || this.dateTimeAdapter.isValid(dates[0])) &&
                (!dates[1] || this.dateTimeAdapter.isValid(dates[1]));
        } else {
            this._values.set([]);
            this.lastValueValid = true;
        }

        this.formatNativeInputValue();
        this.valueChange.next(this._values());
    }

    private createEvent(value: T | (T | null)[] | null): OwlDateTimeInputEvent<T> {
        return { source: this, value, input: this.elementRef.nativeElement };
    }

    /**
     * Parse the typed text with the adapter.
     * With strictFormat, the text is parsed by the display format of the picker,
     * unless the adapter has no strict parsing. A year out of 1000–9999 is a typo then: 1/1/0999 is not parsed.
     * @param current the value the text replaces, the timer takes its date
     */
    private parseInputText(text: string, current: T | null): T | null {
        if (this.strictFormat()) {
            const adapter = this.dateTimeAdapter;
            const result = adapter.parseStrict(text, this.dtPicker.formatString(), current);
            if (result && adapter.isValid(result) &&
                (adapter.compare(result, this.strictMin) < 0 || adapter.compare(result, this.strictMax) > 0)) {
                return adapter.invalid();
            }
            if (result !== undefined) {
                return result;
            }
        }

        const input = this.dtPicker.pickerType() === 'timer'
            ? this.convertTimeStringToDateTimeString(text, current)
            : text;

        return this.dateTimeAdapter.parse(
            input,
            this.dateTimeFormats.parseInput
        );
    }

    /**
     * Convert a time string to a date-time string
     * When pickerType is 'timer', the value in the picker's input is a time string.
     * The dateTimeAdapter parse fn could not parse a time string to a Date Object.
     * Therefore we need this fn to convert a time string to a date-time string.
     */
    private convertTimeStringToDateTimeString(
        timeString: string,
        dateTime: T | null
    ): string | null {
        if (timeString) {
            const v = dateTime || this.dateTimeAdapter.now();
            const dateString = this.dateTimeAdapter.format(
                v,
                this.dateTimeFormats.datePickerInput
            );
            return dateString + ' ' + timeString;
        } else {
            return null;
        }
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
            isBlank(text[index - 1]) &&
            isBlank(text[index + separator.length]);
        const splitAt =
            indexes.find(isSpaced) ??
            // An even number of separators: they all are inside the 'from' date
            (indexes.length % 2 ? indexes[(indexes.length - 1) / 2] : undefined);

        return splitAt === undefined
            ? [text.trim(), '']
            : [
                  text.slice(0, splitAt).trim(),
                  text.slice(splitAt + separator.length).trim()
              ];
    }

    /** Returns whether the model got the value */
    private changeInputInSingleMode(inputValue: string): boolean {
        inputValue = (inputValue || '').trim();

        let result = this.parseInputText(inputValue, this._value());
        this.lastValueValid = !result || this.dateTimeAdapter.isValid(result);
        result = this.dateTimeAdapter.getValidDateOrNull(result);

        // if the newValue is the same as the oldValue, we intend to not fire the valueChange event
        // result equals to null means there is input event, but the input value is invalid
        if (!this.isSameValue(result, this._value()) || result === null) {
            this._value.set(result);
            this.valueChange.next(result);
            this.onModelChange?.(result);
            this.dateTimeInput.emit(this.createEvent(result));
            return true;
        }
        return false;
    }

    /** Returns whether the model got the value */
    private changeInputInRangeFromToMode(inputValue: string): boolean {
        inputValue = (inputValue || '').trim();

        const selectMode = this.selectMode();
        const values = this._values();
        const originalValue = selectMode === 'rangeFrom' ? values[0] : values[1];

        let result = this.parseInputText(inputValue, originalValue);
        this.lastValueValid = !result || this.dateTimeAdapter.isValid(result);
        result = this.dateTimeAdapter.getValidDateOrNull(result);

        // if the newValue is the same as the oldValue, we intend to not fire the valueChange event
        if (
            (selectMode === 'rangeFrom' && this.isSameValue(result, values[0]) && result) ||
            (selectMode === 'rangeTo' && this.isSameValue(result, values[1]) && result)
        ) {
            return false;
        }

        const newValues = selectMode === 'rangeFrom'
            ? [result, values[1]]
            : [values[0], result];
        this._values.set(newValues);
        this.valueChange.next(newValues);
        this.onModelChange?.(newValues);
        this.dateTimeInput.emit(this.createEvent(newValues));
        return true;
    }

    /** Returns whether the model got the values */
    private changeInputInRangeMode(inputValue: string): boolean {
        const [fromString, toString] = this.splitRangeText(inputValue || '');
        const values = this._values();

        let from = this.parseInputText(fromString, values[0]);
        let to = this.parseInputText(toString, values[1]);
        this.lastValueValid =
            (!from || this.dateTimeAdapter.isValid(from)) &&
            (!to || this.dateTimeAdapter.isValid(to));
        from = this.dateTimeAdapter.getValidDateOrNull(from);
        to = this.dateTimeAdapter.getValidDateOrNull(to);

        // if the newValue is the same as the oldValue, we intend to not fire the valueChange event
        if (
            !this.isSameValue(from, values[0]) ||
            !this.isSameValue(to, values[1]) ||
            (from === null && to === null)
        ) {
            const newValues = [from, to];
            this._values.set(newValues);
            this.valueChange.next(newValues);
            this.onModelChange?.(newValues);
            this.dateTimeInput.emit(this.createEvent(newValues));
            return true;
        }
        return false;
    }

    private isSameValue(first: T | null, second: T | null): boolean {
        if (first && second) {
            return this.dateTimeAdapter.compare(first, second) === 0;
        }

        return first === second;
    }
}
