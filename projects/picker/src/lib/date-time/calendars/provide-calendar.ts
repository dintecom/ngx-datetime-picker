import { inject, Provider, Type } from '@angular/core';
import { DateTimeCalendar } from './date-time-calendar';
import { GregorianCalendar } from './gregorian/gregorian-calendar';

/**
 * Provides a calendar on a level: in the providers of a directive, the calendar directives of the library are made
 * with it, of a component, of a route or of the application. The pickers without one show the Gregorian calendar.
 *
 * @example
 * ```typescript
 * @Directive({
 *   selector: '[appMyCalendar]',
 *   providers: provideNgxCalendar(MyCalendar)
 * })
 * export class AppMyCalendar {}
 * ```
 */
export function provideNgxCalendar(calendar: Type<DateTimeCalendar>): Provider[] {
    return [{ provide: DateTimeCalendar, useClass: calendar }];
}

/**
 * Injects the calendar of the place: the Gregorian one when no calendar is provided.
 * @docs-private
 */
export function injectDateTimeCalendar(): DateTimeCalendar {
    return inject(DateTimeCalendar, { optional: true }) ?? inject(GregorianCalendar);
}
