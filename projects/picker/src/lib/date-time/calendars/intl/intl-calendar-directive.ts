import { Directive, inject, input } from '@angular/core';
import { provideNgxCalendar } from '../provide-calendar';
import { IntlCalendar, NGX_INTL_CALENDAR_ID } from './intl-calendar';

/**
 * Gives a calendar of Intl to the pickers inside the element, their popups and dialogs too.
 * An input shows the dates in the calendar of its picker. The calendar may change.
 *
 * @example
 * ```html
 * <div ngxIntlCalendar="persian">
 *   <input [ngxDateTime]="picker" formControlName="birthday" />
 *   <ngx-date-time #picker pickerType="date" />
 * </div>
 * ```
 */
@Directive({
    selector: '[ngxIntlCalendar]',
    providers: [
        ...provideNgxCalendar(IntlCalendar),
        {
            provide: NGX_INTL_CALENDAR_ID,
            useFactory: () => inject(NgxIntlCalendar).ngxIntlCalendar,
        },
    ],
})
export class NgxIntlCalendar {
    /** The id of the calendar in Intl: 'persian', 'islamic-umalqura', 'hebrew'… */
    readonly ngxIntlCalendar = input.required<string>();
}
