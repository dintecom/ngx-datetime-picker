import { computed, Directive, inject, input } from '@angular/core';
import { withDefined } from '../../../utils/object-utils';
import { provideNgxAdapter } from '../provide-adapter';
import {
    IsoStringAdapter,
    NGX_ISO_STRING_ADAPTER_OPTIONS,
    NGX_ISO_STRING_ADAPTER_OPTIONS_SOURCE,
    NgxIsoStringAdapterOptions,
} from './iso-string-adapter';

/**
 * Gives the adapter of the ISO 8601 strings to the pickers inside the element, their popups and dialogs too.
 * An input and its picker are both inside it. The pickers keep the formats of the place when its adapter writes
 * the texts with Intl, and have the default ones (NGX_INTL_FORMATS) otherwise.
 * The ngxFormats directive changes them, on the same element too.
 *
 * @example
 * ```html
 * <ng-container [ngxIsoStringAdapter]="{ timeZone: venue.timeZone }">
 *   <input [ngxDateTime]="picker" formControlName="opensAt" />
 *   <ngx-date-time #picker />
 * </ng-container>
 * ```
 */
@Directive({
    selector: '[ngxIsoStringAdapter]',
    providers: [
        ...provideNgxAdapter(IsoStringAdapter),
        {
            provide: NGX_ISO_STRING_ADAPTER_OPTIONS_SOURCE,
            useFactory: () => inject(NgxIsoStringAdapter).options,
        },
    ],
})
export class NgxIsoStringAdapter {
    /** The options of the adapter, over the ones of NGX_ISO_STRING_ADAPTER_OPTIONS. They may change. */
    readonly ngxIsoStringAdapter = input<
        NgxIsoStringAdapterOptions,
        NgxIsoStringAdapterOptions | '' | null | undefined
    >({}, { transform: value => value || {} });

    private readonly defaults = inject(NGX_ISO_STRING_ADAPTER_OPTIONS, { optional: true }) ?? {};

    /**
     * The options of the adapter: the ones of the input that are given, the defaults for the others.
     * @docs-private
     */
    readonly options = computed<NgxIsoStringAdapterOptions>(() =>
        withDefined(this.defaults, this.ngxIsoStringAdapter()),
    );
}
