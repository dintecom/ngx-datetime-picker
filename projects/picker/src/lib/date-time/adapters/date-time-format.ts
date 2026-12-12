import { inject, InjectionToken } from '@angular/core';
import { withDefined } from '../../utils/object-utils';

/**
 * The formats of the picker. Each adapter has its own type of a format:
 * the adapters that extend IntlDateTimeAdapter take Intl.DateTimeFormatOptions, see NgxIntlFormats.
 *
 * The input reads the typed text by the format it shows the value in.
 *
 * @typeParam TDisplay the type of a format of the adapter
 */
export interface NgxDateTimeFormats<TDisplay = unknown> {
    /** The format of the input when the picker has the calendar and the timer */
    dateTimePickerInput: TDisplay;
    /** The format of the input when the picker has the calendar only */
    datePickerInput: TDisplay;
    /** The format of the input when the picker has the timer only */
    timePickerInput: TDisplay;
    /** The format of the input when the calendar selects a month (yearOnly), datePickerInput when not given */
    monthPickerInput?: TDisplay;
    /** The format of the input when the calendar selects a year (multiYearOnly), datePickerInput when not given */
    yearPickerInput?: TDisplay;
    /** The format of the month and the year in the header of the calendar */
    monthYearLabel: TDisplay;
    /** The format of a day for the screen readers */
    dateA11yLabel: TDisplay;
    /** The format of a month for the screen readers */
    monthYearA11yLabel: TDisplay;
}

/** The formats of the picker, the functions that provide an adapter provide them too. */
export const NGX_DATE_TIME_FORMATS = new InjectionToken<NgxDateTimeFormats>(
    'NGX_DATE_TIME_FORMATS',
);

/**
 * Injects the formats of the picker. Without them, the error tells how to provide them.
 * @docs-private
 */
export function injectDateTimeFormats(): NgxDateTimeFormats {
    const formats = inject(NGX_DATE_TIME_FORMATS, { optional: true });
    if (!formats) {
        throw Error(
            'NgxDateTimePicker: No provider found for NGX_DATE_TIME_FORMATS. Add provideNgxNativeDateAdapter(), ' +
                'provideNgxUnixTimestampAdapter(), provideNgxIsoStringAdapter() or provide the formats of a custom adapter.',
        );
    }
    return formats;
}

/**
 * The given formats over the default ones of an adapter: the formats that are not given, or undefined, are the default ones.
 * @docs-private
 */
export function mergeNgxDateTimeFormats<F extends NgxDateTimeFormats>(
    defaults: F,
    formats: Partial<F>,
): F {
    return withDefined(defaults, formats);
}
