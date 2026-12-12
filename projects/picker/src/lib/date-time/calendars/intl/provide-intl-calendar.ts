import { Provider } from '@angular/core';
import { provideNgxCalendar } from '../provide-calendar';
import { IntlCalendar, NGX_INTL_CALENDAR_ID } from './intl-calendar';

/**
 * Provides a calendar of Intl: 'persian', 'islamic-umalqura', 'hebrew', 'buddhist', 'japanese', 'chinese'…
 * It works on any level: in the application config, in the providers of a route and of a component.
 * The ngxIntlCalendar directive gives it to the pickers of an element of a template.
 *
 * @param id The id of the calendar in Intl
 *
 * @example
 * ```typescript
 * bootstrapApplication(App, {
 *   providers: [provideNgxNativeDateAdapter(), provideNgxIntlCalendar('persian')]
 * });
 * ```
 */
export function provideNgxIntlCalendar(id: string): Provider[] {
    return [
        ...provideNgxCalendar(IntlCalendar),
        { provide: NGX_INTL_CALENDAR_ID, useValue: () => id },
    ];
}
