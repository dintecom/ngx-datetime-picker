import { Directive } from '@angular/core';
import { provideNgxGregorianCalendar } from './provide-gregorian-calendar';

/**
 * Gives the Gregorian calendar to the pickers inside the element, their popups and dialogs too,
 * in a part of an application that has another calendar. An input shows the dates in the calendar of its picker.
 *
 * @example
 * ```html
 * <div ngxGregorianCalendar>
 *   <input [ngxDateTime]="picker" formControlName="createdAt" />
 *   <ngx-date-time #picker />
 * </div>
 * ```
 */
@Directive({
    selector: '[ngxGregorianCalendar]',
    providers: provideNgxGregorianCalendar(),
})
export class NgxGregorianCalendar {}
