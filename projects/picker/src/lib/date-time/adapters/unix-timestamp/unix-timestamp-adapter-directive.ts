import { Directive } from '@angular/core';
import { provideNgxAdapter } from '../provide-adapter';
import { UnixTimestampAdapter } from './unix-timestamp-adapter';

/**
 * Gives the adapter of the Unix timestamps to the pickers inside the element, their popups and dialogs too.
 * An input and its picker are both inside it. The pickers keep the formats of the place when its adapter writes
 * the texts with Intl, and have the default ones (NGX_INTL_FORMATS) otherwise.
 * The ngxFormats directive changes them, on the same element too.
 *
 * @example
 * ```html
 * <ng-container ngxUnixTimestampAdapter>
 *   <input [ngxDateTime]="picker" formControlName="createdAt" />
 *   <ngx-date-time #picker />
 * </ng-container>
 * ```
 */
@Directive({
    selector: '[ngxUnixTimestampAdapter]',
    providers: provideNgxAdapter(UnixTimestampAdapter),
})
export class NgxUnixTimestampAdapter {}
