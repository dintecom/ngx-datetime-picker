import { computed, Directive, input, signal } from '@angular/core';
import { NgxDateTimeDuration } from './date-time-duration';
import type { NgxDateTimeInput } from './date-time-input';

/**
 * The 'from' and the 'to' of one range on two form controls, as `mat-date-range-input` of Material.
 * It goes on an element around a `rangeFrom` and a `rangeTo` input: the control of each one has a date,
 * the end of the range of that input, and the picker of each one shows the whole range.
 *
 * @example
 * ```html
 * <div ngxDateTimeRange>
 *   <input [ngxDateTime]="from" [ngxDateTimeTrigger]="from" selectMode="rangeFrom" formControlName="start" />
 *   <ngx-date-time #from pickerType="date" />
 *   <input [ngxDateTime]="to" [ngxDateTimeTrigger]="to" selectMode="rangeTo" formControlName="end" />
 *   <ngx-date-time #to pickerType="date" />
 * </div>
 * ```
 */
@Directive({
    selector: '[ngxDateTimeRange]',
    exportAs: 'ngxDateTimeRange',
})
export class NgxDateTimeRange<T> {
    /** The longest range: the 'to' is not later than the 'from' and it, as { months: 12 }. See maxRange of the inputs */
    readonly maxRange = input<NgxDateTimeDuration | null>(null);

    private readonly inputs = signal<readonly NgxDateTimeInput<T>[]>([]);

    /** The input of the 'from' */
    readonly fromInput = computed(() => this.inputOf('rangeFrom'));

    /** The input of the 'to' */
    readonly toInput = computed(() => this.inputOf('rangeTo'));

    /** The 'from' and the 'to': the values of the two inputs */
    readonly range = computed<[T | null, T | null]>(() => [
        this.fromInput()?.currentValue() ?? null,
        this.toInput()?.currentValue() ?? null,
    ]);

    /** @docs-private */
    register(input: NgxDateTimeInput<T>): void {
        this.inputs.update(inputs => [...inputs, input]);
    }

    /** @docs-private */
    unregister(input: NgxDateTimeInput<T>): void {
        this.inputs.update(inputs => inputs.filter(registered => registered !== input));
    }

    /** The input of the other end of the range */
    otherEndOf(input: NgxDateTimeInput<T>): NgxDateTimeInput<T> | null {
        const from = this.fromInput();
        return input === from ? this.toInput() : input === this.toInput() ? from : null;
    }

    private inputOf(mode: 'rangeFrom' | 'rangeTo'): NgxDateTimeInput<T> | null {
        return this.inputs().find(input => input.selectMode() === mode) ?? null;
    }
}
