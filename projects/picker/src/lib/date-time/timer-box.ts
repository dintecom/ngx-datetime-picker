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
    viewChild,
    ViewEncapsulation,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { of, Subject, timer } from 'rxjs';
import { debounce } from 'rxjs/operators';
import { localeDigits } from '../utils/locale-utils';
import { DateTimeAdapter } from './adapters/date-time-adapter';
import { adapterLocale, hourOfDay, numberInput } from './date-time-base';
import { NGX_DATE_TIME_OPTIONS } from './options';

/** A box of the timer: the hours, the minutes or the seconds with the arrows to step them */
@Component({
    selector: 'ngx-date-time-timer-box',
    exportAs: 'ngxDateTimeTimerBox',
    templateUrl: './timer-box.html',
    styleUrls: ['./timer-box.scss', './controls.scss'],
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'ngx-dt-timer-box',
    },
})
export class NgxTimerBox {
    private readonly options = inject(NGX_DATE_TIME_OPTIONS);
    private readonly injector = inject(Injector);
    private readonly locale = adapterLocale(inject(DateTimeAdapter, { optional: true }));

    /** The digits of the locale: the box shows the value in them and takes them typed, as the Latin ones */
    private readonly digits = computed(() => localeDigits(this.locale()));

    readonly showDivider = input(false);

    readonly upBtnAriaLabel = input<string>();

    readonly upBtnDisabled = input<boolean>();

    readonly downBtnAriaLabel = input<string>();

    readonly downBtnDisabled = input<boolean>();

    /** Whether the box is disabled: the typed text, the arrows, the arrow keys and the wheel */
    readonly disabled = input(false, { transform: booleanAttribute });

    /** Whether the box is the hour of the 12-hour clock: a typed hour is in the AM or the PM of the value */
    readonly hour12Timer = input(false, { transform: booleanAttribute });

    /** The value the box shows when it is not the value itself: the hour of the 12-hour clock */
    readonly boxValue = input<number>();

    readonly value = input<number>();

    readonly min = input.required<number>();

    readonly max = input.required<number>();

    readonly step = input(1);

    /** Whether the value goes from the max to the min and back. Defaults to the wrapTimer global option. */
    readonly wrap = input(this.options.wrapTimer, { transform: booleanAttribute });

    /**
     * Milliseconds to wait after typing before applying the value, 0 applies it at once.
     * Defaults to the timerInputDebounce global option.
     */
    readonly inputDebounce = input(this.options.timerInputDebounce, {
        transform: numberInput(this.options.timerInputDebounce),
    });

    readonly inputLabel = input<string>();

    /** Emits the value the arrows, the arrow keys or the wheel step to */
    readonly valueChange = output<number>();

    /** Emits the typed value */
    readonly inputChange = output<number>();

    protected readonly upDisabled = computed(() => this.disabled() || !!this.upBtnDisabled());

    protected readonly downDisabled = computed(() => this.disabled() || !!this.downBtnDisabled());

    private readonly valueInput = viewChild.required<ElementRef<HTMLInputElement>>('valueInput');

    /** The typed texts, applied after the debounce */
    private readonly inputStream = new Subject<string>();

    private hasFocus = false;

    /** Whether the user typed into the box: the typed text is shown as is until the focus leaves */
    private editing = false;

    protected get displayValue(): string {
        if (this.hasFocus && this.editing) {
            // The text the user is typing is not reformatted
            return this.valueInput().nativeElement.value;
        }

        const value = this.boxValue() ?? this.value();
        if (value === null || value === undefined || isNaN(value)) {
            return '';
        }
        return this.digits().format(value, 2);
    }

    constructor() {
        this.inputStream
            .pipe(
                debounce(() => (this.inputDebounce() > 0 ? timer(this.inputDebounce()) : of(0))),
                takeUntilDestroyed(),
            )
            .subscribe(text => this.updateValueViaInput(text));
    }

    /** With wrap, past the max goes to the min (59 → 0), otherwise carries over to the larger unit. */
    protected upBtnClicked(): void {
        const value = this.stepBase + this.step();
        this.updateValue(this.wrap() && value > this.max() ? this.min() : value);
    }

    /** With wrap, past the min goes to the max (0 → 59), otherwise carries over to the larger unit. */
    protected downBtnClicked(): void {
        const value = this.stepBase - this.step();
        this.updateValue(this.wrap() && value < this.min() ? this.max() : value);
    }

    protected handleInputChange(text: string): void {
        this.editing = true;
        this.inputStream.next(text);
    }

    protected focusIn(): void {
        this.hasFocus = true;
        this.valueInput().nativeElement.select();
    }

    /** Applies the typed text at once. A box that the focus only passed sets nothing. */
    protected focusOut(text: string): void {
        const typed = this.editing;
        this.hasFocus = false;
        this.editing = false;
        if (typed) {
            // Drop the typed text waiting for the debounce: it would set the value again, over a later change
            this.inputStream.next('');
            this.updateValueViaInput(text);
        }
    }

    /** The wheel over the box steps the value instead of scrolling the page */
    protected handleWheel(event: WheelEvent): void {
        if (this.disabled()) {
            return;
        }
        if (event.deltaY < 0 && !this.upDisabled()) {
            this.upBtnClicked();
        } else if (event.deltaY > 0 && !this.downDisabled()) {
            this.downBtnClicked();
        }
        event.preventDefault();
    }

    /** The value the arrows step from: the typed number while it is not applied yet */
    private get stepBase(): number {
        if (this.editing) {
            const typed = this.parseTyped(this.valueInput().nativeElement.value);
            if (typed !== null) {
                return this.hour12Timer() ? hourOfDay(typed, (this.value() ?? 0) >= 12) : typed;
            }
        }
        return this.value() ?? this.min();
    }

    /** Applies the arrow buttons, keys or wheel: the box shows the new value even while focused */
    private updateValue(value: number): void {
        this.editing = false;
        // Drop the typed text waiting for the debounce, the arrows already stepped from it
        this.inputStream.next('');
        this.valueChange.emit(value);
        if (this.hasFocus) {
            // Keep the new value selected, so typing replaces it
            afterNextRender(() => this.valueInput().nativeElement.select(), {
                injector: this.injector,
            });
        }
    }

    private updateValueViaInput(text: string): void {
        const typed = this.parseTyped(text);
        if (typed !== null) {
            this.inputChange.emit(typed);
        }
    }

    /** The typed number between the min and the max, null for other text: a letter does not give 0 */
    private parseTyped(text: string): number | null {
        const trimmed = this.digits().toLatin(text.trim());
        if (!/^\d+$/.test(trimmed)) {
            return null;
        }
        const value = Number(trimmed);
        return value >= this.min() && value <= this.max() ? value : null;
    }
}
