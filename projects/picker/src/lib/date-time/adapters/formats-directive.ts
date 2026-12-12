import { computed, Directive, inject, InjectionToken, input } from '@angular/core';
import { DateTimeAdapter } from './date-time-adapter';
import {
    mergeNgxDateTimeFormats,
    NGX_DATE_TIME_FORMATS,
    NgxDateTimeFormats,
} from './date-time-format';
import { IntlDateTimeAdapter } from './intl-date-time-adapter';
import { NGX_INTL_FORMATS } from './intl-format';

/** The formats in their order */
const FORMAT_KEYS: (keyof NgxDateTimeFormats)[] = [
    'dateTimePickerInput',
    'datePickerInput',
    'timePickerInput',
    'monthPickerInput',
    'yearPickerInput',
    'monthYearLabel',
    'dateA11yLabel',
    'monthYearA11yLabel',
];

/**
 * The default formats of the adapter that provideNgxAdapter() provides, on its level.
 * @docs-private
 */
export const NGX_ADAPTER_DEFAULT_FORMATS = new InjectionToken<NgxDateTimeFormats>(
    'NGX_ADAPTER_DEFAULT_FORMATS',
);

/** Whether two adapters take the same formats: both write the texts with Intl, or they are of one class */
function takeSameFormats(
    adapter: DateTimeAdapter<unknown>,
    other: DateTimeAdapter<unknown> | null,
): boolean {
    return (
        other !== null &&
        ((adapter instanceof IntlDateTimeAdapter && other instanceof IntlDateTimeAdapter) ||
            adapter.constructor === other.constructor)
    );
}

/**
 * The formats of a level: the ngxFormats directive and provideNgxAdapter() provide them.
 * - With an adapter of provideNgxAdapter() on the level, they start from the formats of the place when its adapter takes
 *   the same formats, so that the pickers look like the others, and from the default ones of the adapter otherwise;
 * - without one, from the formats of the place.
 * The formats of the ngxFormats directive of the level are over them. The directive and an adapter on one element
 * give the same formats, whichever provider Angular takes.
 * @docs-private
 */
export function formatsOfLevel(): NgxDateTimeFormats | null {
    const own = inject(NgxFormats, { self: true, optional: true });
    const adapter = inject(DateTimeAdapter, { self: true, optional: true });
    const defaults =
        inject(NGX_ADAPTER_DEFAULT_FORMATS, { self: true, optional: true }) ??
        (adapter instanceof IntlDateTimeAdapter ? NGX_INTL_FORMATS : null);
    const placeFormats = inject(NGX_DATE_TIME_FORMATS, { skipSelf: true, optional: true });
    const placeAdapter = inject(DateTimeAdapter, { skipSelf: true, optional: true });

    const base =
        adapter && defaults && !(placeFormats && takeSameFormats(adapter, placeAdapter))
            ? defaults
            : placeFormats;
    if (!own || !base) {
        // Without formats, the picker tells how to provide them
        return base;
    }

    // The formats follow the input: each one reads the current ones
    const current = computed(() => mergeNgxDateTimeFormats(base, own.ngxFormats()));
    const formats = {} as NgxDateTimeFormats;
    for (const key of FORMAT_KEYS) {
        Object.defineProperty(formats, key, { enumerable: true, get: () => current()[key] });
    }
    return formats;
}

/**
 * Changes the formats of the pickers inside the element, their popups and dialogs too. The adapter stays.
 * The formats are partial: the ones given replace the formats of the place, the others stay. They may change.
 * On the element of an adapter directive, they replace the formats that it gives.
 * A format is of the adapter: Intl.DateTimeFormatOptions for the native, the Unix timestamp and the ISO string ones.
 *
 * @example
 * ```html
 * <div [ngxFormats]="{ datePickerInput: { year: 'numeric', month: 'long', day: 'numeric' } }">
 *   <input [ngxDateTime]="picker" formControlName="birthday" />
 *   <ngx-date-time #picker pickerType="date" />
 * </div>
 * ```
 */
@Directive({
    selector: '[ngxFormats]',
    providers: [{ provide: NGX_DATE_TIME_FORMATS, useFactory: formatsOfLevel }],
})
export class NgxFormats {
    /** The formats to change */
    readonly ngxFormats = input<
        Partial<NgxDateTimeFormats>,
        Partial<NgxDateTimeFormats> | '' | null | undefined
    >({}, { transform: value => value || {} });
}
