import { NgxDateTimeFormats } from './date-time-format';

/** The formats of the adapters that extend IntlDateTimeAdapter, the native one as an example: Intl.DateTimeFormatOptions */
export type NgxIntlFormats = NgxDateTimeFormats<Intl.DateTimeFormatOptions>;

/**
 * Whether the format is the options of Intl. The format of an adapter of a date library may be a string.
 * @docs-private
 */
export function isIntlFormat(format: unknown): format is Intl.DateTimeFormatOptions {
    return !!format && typeof format === 'object';
}

/** The default formats of the adapters that extend IntlDateTimeAdapter */
export const NGX_INTL_FORMATS: NgxIntlFormats = {
    dateTimePickerInput: {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
    },
    datePickerInput: { year: 'numeric', month: 'numeric', day: 'numeric' },
    timePickerInput: { hour: 'numeric', minute: 'numeric' },
    monthPickerInput: { year: 'numeric', month: 'numeric' },
    yearPickerInput: { year: 'numeric' },
    monthYearLabel: { year: 'numeric', month: 'short' },
    dateA11yLabel: { year: 'numeric', month: 'long', day: 'numeric' },
    monthYearA11yLabel: { year: 'numeric', month: 'long' },
};
