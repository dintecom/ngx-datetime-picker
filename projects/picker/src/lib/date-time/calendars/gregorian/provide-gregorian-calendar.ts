import { Provider } from '@angular/core';
import { provideNgxCalendar } from '../provide-calendar';
import { GregorianCalendar } from './gregorian-calendar';

/**
 * Provides the Gregorian calendar, the default one: in a part of an application that has another calendar.
 * It works on any level: in the application config, in the providers of a route and of a component.
 * The ngxGregorianCalendar directive gives it to the pickers of an element of a template.
 */
export function provideNgxGregorianCalendar(): Provider[] {
    return provideNgxCalendar(GregorianCalendar);
}
