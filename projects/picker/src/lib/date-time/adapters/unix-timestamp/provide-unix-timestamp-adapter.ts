import { Provider } from '@angular/core';
import { NgxIntlFormats } from '../intl-format';
import { provideIntlAdapter } from '../provide-adapter';
import { UnixTimestampAdapter } from './unix-timestamp-adapter';

/**
 * Provides the adapter for the Unix timestamps (milliseconds) and its formats.
 * It works on any level: in the application config, in the providers of a route and of a component.
 *
 * @param formats The formats to change, the others are the default ones (NGX_INTL_FORMATS)
 *
 * @example
 * ```typescript
 * bootstrapApplication(App, {
 *   providers: [provideNgxUnixTimestampAdapter()]
 * });
 * ```
 */
export function provideNgxUnixTimestampAdapter(formats: Partial<NgxIntlFormats> = {}): Provider[] {
    return provideIntlAdapter(UnixTimestampAdapter, formats);
}
