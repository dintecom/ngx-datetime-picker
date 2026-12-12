import { Overlay, ScrollStrategy } from '@angular/cdk/overlay';
import { inject, InjectionToken, Provider } from '@angular/core';
import { withDefined } from '../utils/object-utils';

/**
 * The options of the pickers: the global defaults of their inputs.
 * An input set on the element wins over the option.
 */
export interface NgxDateTimeOptions {
    /** The grid of the multi-year view */
    multiYear: {
        yearsPerRow: number;
        yearRows: number;
    };

    /** Default of the rangeSeparator input of input[ngxDateTime] */
    rangeSeparator: string;

    /** Default of the pickerMode input of ngx-date-time */
    pickerMode: 'popup' | 'dialog';
    /** Default of the panelClass input of ngx-date-time */
    panelClass: string | string[];
    /** Default of the backdropClass input of ngx-date-time */
    backdropClass: string | string[];
    /**
     * Default of the scrollStrategy input of ngx-date-time, for the popup only.
     * A factory, as a strategy serves one overlay. It runs in an injection context, so inject() works in it.
     */
    scrollStrategy: () => ScrollStrategy;
    /** Default of the lazyValidation input of ngx-date-time and ngx-date-time-inline */
    lazyValidation: boolean;

    /** Default of the firstDayOfWeek input: 0 is Sunday, 6 is Saturday, null takes it from the locale */
    firstDayOfWeek: number | null;
    /** Default of the hideOtherMonths input */
    hideOtherMonths: boolean;
    /** Default of the showCalendarWeeks input */
    showCalendarWeeks: boolean;

    /** Default of the hour12Timer input: null takes the clock from the locale */
    hour12Timer: boolean | null;
    /** Default of the showSecondsTimer input */
    showSecondsTimer: boolean;
    /** Default of the stepHour input */
    stepHour: number;
    /** Default of the stepMinute input */
    stepMinute: number;
    /** Default of the stepSecond input */
    stepSecond: number;
    /** Default of the wrapTimer input */
    wrapTimer: boolean;
    /** Default of the timerInputDebounce input, in milliseconds */
    timerInputDebounce: number;
}

/** The options to give to provideNgxDateTime: any of them, the other ones come from the level above. */
export type NgxDateTimePartialOptions = Partial<Omit<NgxDateTimeOptions, 'multiYear'>> & {
    multiYear?: Partial<NgxDateTimeOptions['multiYear']>;
};

/** @docs-private */
export function defaultNgxDateTimeOptions(): NgxDateTimeOptions {
    return {
        multiYear: {
            yearsPerRow: 3,
            yearRows: 7,
        },
        rangeSeparator: '-',
        pickerMode: 'popup',
        panelClass: [],
        backdropClass: [],
        scrollStrategy: () => inject(Overlay).scrollStrategies.block(),
        lazyValidation: false,
        firstDayOfWeek: null,
        hideOtherMonths: false,
        showCalendarWeeks: false,
        hour12Timer: null,
        showSecondsTimer: false,
        stepHour: 1,
        stepMinute: 1,
        stepSecond: 1,
        wrapTimer: false,
        timerInputDebounce: 750,
    };
}

/** The options of the pickers. The token has the default ones, use provideNgxDateTime to change them. */
export const NGX_DATE_TIME_OPTIONS = new InjectionToken<NgxDateTimeOptions>(
    'NGX_DATE_TIME_OPTIONS',
    {
        providedIn: 'root',
        factory: defaultNgxDateTimeOptions,
    },
);

/**
 * Sets the options of the pickers.
 * It works on any level: in the application config, in the providers of a route and of a component.
 * The options of a level go over the ones of the level above, so a level gives only what it changes.
 * An input set on the element wins over all of them.
 *
 * The library needs no other providers but a date adapter:
 * `provideNgxNativeDateAdapter()`, `provideNgxUnixTimestampAdapter()` or `provideNgxIsoStringAdapter()`.
 *
 * @example
 * ```typescript
 * // app.config.ts
 * providers: [
 *   provideNgxNativeDateAdapter(),
 *   provideNgxDateTime({ showSecondsTimer: true, hour12Timer: true })
 * ]
 *
 * // A page: showSecondsTimer stays true here
 * @Component({
 *   providers: [provideNgxDateTime({ stepMinute: 15 })]
 * })
 * export class ReportsPage { }
 * ```
 */
export function provideNgxDateTime(options: NgxDateTimePartialOptions): Provider {
    return {
        provide: NGX_DATE_TIME_OPTIONS,
        useFactory: (): NgxDateTimeOptions =>
            mergeOptions(
                // There is no level above the root one
                inject(NGX_DATE_TIME_OPTIONS, { skipSelf: true, optional: true }) ??
                    defaultNgxDateTimeOptions(),
                options,
            ),
    };
}

/**
 * Puts the given options over the ones of the level above.
 * An option that is undefined does not change the one above.
 */
function mergeOptions(
    parent: NgxDateTimeOptions,
    options: NgxDateTimePartialOptions,
): NgxDateTimeOptions {
    const { multiYear, ...rest } = options;
    return { ...withDefined(parent, rest), multiYear: withDefined(parent.multiYear, multiYear) };
}
