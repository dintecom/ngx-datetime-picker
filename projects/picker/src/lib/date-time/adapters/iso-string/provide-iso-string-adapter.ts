import { Provider } from '@angular/core';
import {
    IsoStringAdapter,
    NGX_ISO_STRING_ADAPTER_OPTIONS,
    NgxIsoStringAdapterOptions
} from './iso-string-adapter';
import { NgxIntlFormats } from '../intl-format';
import { provideIntlAdapter } from '../provide-adapter';

/**
 * Provides the adapter for the ISO 8601 strings and its formats.
 * It works on any level: in the application config, in the providers of a route and of a component.
 * The ngxIsoStringAdapter directive gives the adapter to the pickers of an element of a template.
 *
 * @param formats The formats to change, the others are the default ones (NGX_INTL_FORMATS)
 * @param options The options of the adapter: the kind of a new value and the time zone of the clock.
 * They are the defaults of the ngxIsoStringAdapter directives too.
 *
 * @example
 * ```typescript
 * bootstrapApplication(App, {
 *   providers: [provideNgxIsoStringAdapter(undefined, { timeZone: 'America/New_York' })]
 * });
 * ```
 */
export function provideNgxIsoStringAdapter(
    formats: Partial<NgxIntlFormats> = {},
    options?: NgxIsoStringAdapterOptions
): Provider[] {
    const providers = provideIntlAdapter(IsoStringAdapter, formats);
    if (options) {
        providers.push({ provide: NGX_ISO_STRING_ADAPTER_OPTIONS, useValue: options });
    }
    return providers;
}
