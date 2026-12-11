import { Provider } from '@angular/core';
import { NativeDateAdapter } from './native-date-adapter';
import { NgxIntlFormats } from '../intl-format';
import { provideIntlAdapter } from '../provide-adapter';

/**
 * Provides the adapter for the native JavaScript `Date` and its formats.
 * It works on any level: in the application config, in the providers of a route and of a component.
 *
 * @param formats The formats to change, the others are the default ones (NGX_INTL_FORMATS)
 *
 * @example
 * ```typescript
 * bootstrapApplication(App, {
 *   providers: [
 *     provideNgxNativeDateAdapter({ datePickerInput: { year: 'numeric', month: 'short', day: 'numeric' } })
 *   ]
 * });
 * ```
 */
export function provideNgxNativeDateAdapter(formats: Partial<NgxIntlFormats> = {}): Provider[] {
    return provideIntlAdapter(NativeDateAdapter, formats);
}
