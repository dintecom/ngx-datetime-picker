import { Provider, Type } from '@angular/core';
import { DateTimeAdapter } from './date-time-adapter';
import {
    mergeNgxDateTimeFormats,
    NGX_DATE_TIME_FORMATS,
    NgxDateTimeFormats,
} from './date-time-format';
import { formatsOfLevel, NGX_ADAPTER_DEFAULT_FORMATS } from './formats-directive';
import { IntlDateTimeAdapter } from './intl-date-time-adapter';
import { NGX_INTL_FORMATS, NgxIntlFormats } from './intl-format';

/**
 * Provides an adapter and its formats on a level: in the providers of a directive, the adapter directives of the library
 * are made with it, of a component, of a route or of the application.
 * The pickers keep the formats of the place when its adapter takes the same formats, so that they look like the others:
 * the adapters that extend IntlDateTimeAdapter take the same formats, the other ones the formats of their class.
 * They have the default formats of the adapter otherwise. The ngxFormats directive changes them, on the same element too.
 *
 * @param adapter The class of the adapter
 * @param formats The default formats of the adapter, NGX_INTL_FORMATS for an adapter that extends IntlDateTimeAdapter
 *
 * @example
 * ```typescript
 * @Directive({
 *   selector: '[appLuxonAdapter]',
 *   providers: provideNgxAdapter(LuxonAdapter)
 * })
 * export class AppLuxonAdapter {}
 * ```
 */
export function provideNgxAdapter<T>(
    adapter: Type<DateTimeAdapter<T>>,
    formats?: NgxDateTimeFormats,
): Provider[] {
    if (!formats && !(adapter.prototype instanceof IntlDateTimeAdapter)) {
        throw Error(
            `provideNgxAdapter: Give the formats of ${adapter.name}: it does not extend IntlDateTimeAdapter, ` +
                'so the formats of Intl do not fit it.',
        );
    }
    return [
        { provide: DateTimeAdapter, useClass: adapter },
        ...(formats ? [{ provide: NGX_ADAPTER_DEFAULT_FORMATS, useValue: formats }] : []),
        { provide: NGX_DATE_TIME_FORMATS, useFactory: formatsOfLevel },
    ];
}

/**
 * The providers of an adapter that extends IntlDateTimeAdapter: the given formats over NGX_INTL_FORMATS.
 * Unlike provideNgxAdapter(), the formats do not follow the ones of the level above.
 * @docs-private
 */
export function provideIntlAdapter(
    adapter: Type<IntlDateTimeAdapter<unknown>>,
    formats: Partial<NgxIntlFormats>,
): Provider[] {
    return [
        { provide: DateTimeAdapter, useClass: adapter },
        {
            provide: NGX_DATE_TIME_FORMATS,
            useValue: mergeNgxDateTimeFormats(NGX_INTL_FORMATS, formats),
        },
    ];
}
