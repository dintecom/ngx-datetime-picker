/** The names of 22.3.x and earlier that the migration to 22.4 changes */

export const PACKAGE = '@dintecom/ngx-datetime-picker';

/** Where the migration cannot change the code itself, it leaves this comment */
export const TODO = 'TODO(@dintecom/ngx-datetime-picker)';

/**
 * The renamed exports that are not a plain change of the prefix.
 * Any other export that starts with `Owl`, `OWL_` or `provideOwl` takes `Ngx`, `NGX_` or `provideNgx`.
 */
const RENAMED_SYMBOLS: Readonly<Record<string, string>> = {
    // 22.2: the type suffixes
    OwlDateTimeComponent: 'NgxDateTime',
    OwlDateTimeInlineComponent: 'NgxDateTimeInline',
    OwlDateTimeInputDirective: 'NgxDateTimeInput',
    OwlDateTimeTriggerDirective: 'NgxDateTimeTrigger',
    OwlCalendarComponent: 'NgxCalendar',
    OwlMonthViewComponent: 'NgxMonthView',
    OwlYearViewComponent: 'NgxYearView',
    OwlMultiYearViewComponent: 'NgxMultiYearView',
    OwlCalendarBodyComponent: 'NgxCalendarBody',
    OwlTimerComponent: 'NgxTimer',
    OwlTimerBoxComponent: 'NgxTimerBox',
    OwlHourInputComponent: 'NgxHourInput',
    // 22.2: the provider functions
    provideOwlDateTimeOptions: 'provideNgxDateTime',
    owlNativeDateTimeProviders: 'provideNgxNativeDateAdapter',
    provideOwlNativeDateTimeWithFormats: 'provideNgxNativeDateAdapter',
    owlNativeDateTimeProvidersWithFormats: 'provideNgxNativeDateAdapter',
    provideOwlUnixTimestampDateTimeWithFormats: 'provideNgxUnixTimestampAdapter',
    Options: 'NgxDateTimeOptions',
    DefaultOptions: 'NgxDateTimePartialOptions',
    // 22.3: the adapters and their formats
    provideOwlNativeDateTime: 'provideNgxNativeDateAdapter',
    provideOwlUnixTimestampDateTime: 'provideNgxUnixTimestampAdapter',
    NativeDateTimeAdapter: 'NativeDateAdapter',
    UnixTimestampDateTimeAdapter: 'UnixTimestampAdapter',
    OWL_NATIVE_DATE_TIME_FORMATS: 'NGX_INTL_FORMATS',
    OWL_UNIX_TIMESTAMP_DATE_TIME_FORMATS: 'NGX_INTL_FORMATS',
    OwlNativeDateTimeFormats: 'NgxIntlFormats',
    OwlUnixTimestampDateTimeFormats: 'NgxIntlFormats',
    // 22.4: the types take the prefix
    DateView: 'NgxCalendarView',
    DateViewType: 'NgxCalendarView',
    PickerType: 'NgxPickerType',
    PickerMode: 'NgxPickerMode',
    SelectMode: 'NgxSelectMode',
    CalendarCell: 'NgxCalendarCell',
};

/** The renamed members of the exports: `DateView.MULTI_YEARS` is `NgxCalendarView.MULTI_YEAR` */
export const RENAMED_MEMBERS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
    DateView: { MULTI_YEARS: 'MULTI_YEAR' },
};

/** The values of `pickerType` of 22.3, the ones of `kind` and of the formats take their place */
export const PICKER_TYPES: Readonly<Record<string, string>> = {
    both: 'dateTime',
    calendar: 'date',
    timer: 'time',
};
export const PICKER_TYPE = 'pickerType';
export const PICKER_TYPE_OWNERS = ['owl-date-time', 'owl-date-time-inline'];

/** The renamed properties: the format of the picker with the calendar and the timer */
export const RENAMED_PROPERTIES: Readonly<Record<string, string>> = {
    fullPickerInput: 'dateTimePickerInput',
};

/** The multi-year view of `startView`: `'multi-years'` is `'multi-year'` */
export const MULTI_YEAR_VIEW = ['multi-years', 'multi-year'] as const;
export const START_VIEW = 'startView';

/** The exports of 22.2 that are not needed any more: the migration takes them out of the arrays */
export const REMOVED_SYMBOLS: Readonly<Record<string, string>> = {
    owlDateTimeProviders:
        'owlDateTimeProviders() is removed, the picker needs a date adapter only.',
    provideOwlDialog: 'provideOwlDialog() is removed, the dialog needs no providers.',
    OWL_DATE_TIME_LOCALE_PROVIDER:
        'OWL_DATE_TIME_LOCALE_PROVIDER is removed, NGX_DATE_TIME_LOCALE defaults to LOCALE_ID.',
    OWL_DATETIME_VALUE_ACCESSOR: 'OWL_DATETIME_VALUE_ACCESSOR is removed.',
    OWL_DATETIME_VALIDATORS: 'OWL_DATETIME_VALIDATORS is removed.',
    optionsProviders:
        'optionsProviders is removed, set the options with provideNgxDateTime(options).',
    defaultOptionsFactory:
        'defaultOptionsFactory is removed, set the options with provideNgxDateTime(options).',
    multiYearOptionsFactory:
        'multiYearOptionsFactory is removed, set the options with provideNgxDateTime(options).',
};

/** `provideOwlDateTime()` without options is removed, with options it is `provideNgxDateTime(options)` */
export const PROVIDE_OPTIONS = 'provideOwlDateTime';

/** `OptionsTokens.all` and `OptionsTokens.multiYear` of 22.2 are one token */
export const OPTIONS_TOKENS = 'OptionsTokens';
export const OPTIONS_TOKEN = 'NGX_DATE_TIME_OPTIONS';

/** The standalone components and directives that replace `OwlDateTimeModule` */
export const DATE_TIME_MODULE = 'OwlDateTimeModule';
export const DATE_TIME_MODULE_EXPORTS = [
    'NgxDateTime',
    'NgxDateTimeTrigger',
    'NgxDateTimeInput',
    'NgxDateTimeInline',
];

/** The module of the adapter and the provider function that replaces it */
export const ADAPTER_MODULES: Readonly<Record<string, string>> = {
    OwlNativeDateTimeModule: 'provideNgxNativeDateAdapter',
};

/** The provider functions of the options: their `strictFormat` option is removed */
export const OPTIONS_PROVIDERS = [PROVIDE_OPTIONS, 'provideOwlDateTimeOptions'];

/** The removed input of `input[owlDateTime]` and option: the input always reads the typed text by its format */
export const STRICT_FORMAT = 'strictFormat';
export const STRICT_FORMAT_OWNER = 'owlDateTime';

/** The new name of an export, `null` for a name that is not an old export of the library */
export function renamedSymbol(name: string): string | null {
    if (Object.hasOwn(RENAMED_SYMBOLS, name)) return RENAMED_SYMBOLS[name];
    if (/^Owl[A-Z]/.test(name)) return 'Ngx' + name.slice(3);
    if (name.startsWith('OWL_')) return 'NGX_' + name.slice(4);
    if (/^provideOwl[A-Z]/.test(name)) return 'provideNgx' + name.slice(10);
    return null;
}

/** The elements of the library */
export const ELEMENTS = [
    'owl-date-time',
    'owl-date-time-inline',
    'owl-date-time-container',
    'owl-date-time-calendar',
    'owl-date-time-month-view',
    'owl-date-time-year-view',
    'owl-date-time-multi-year-view',
    'owl-date-time-timer',
    'owl-date-time-timer-box',
    'owl-hour-input',
];

/** The attributes of the library: the selectors of its directives and their inputs */
export const ATTRIBUTES = [
    'owlDateTime',
    'owlDateTimeTrigger',
    'owlDateTimeFilter',
    'owl-date-time-calendar-body',
];

/** The `exportAs` names */
export const EXPORT_AS = [
    'owlDateTime',
    'owlDateTimeCalendar',
    'owlDateTimeCalendarBody',
    'owlDateTimeContainer',
    'owlDateTimeInput',
    'owlDateTimeTimer',
    'owlDateTimeTimerBox',
    'owlHourInput',
    'owlMonthView',
    'owlYearView',
];

/** The outputs renamed on one element: `[element or attribute, old output, new output]` */
export const RENAMED_OUTPUTS: readonly (readonly [string, string, string])[] = [
    ['owl-date-time-year-view', 'change', 'selectedChange'],
    ['owl-date-time-multi-year-view', 'change', 'selectedChange'],
    ['owl-date-time-calendar-body', 'select', 'selectedValueChange'],
    // Emitted at the same moment as beforePickerClose
    ['owl-date-time', 'pickerClosing', 'beforePickerClose'],
];

/** The inputs renamed on the elements: `[elements, old input, new input]` */
export const RENAMED_INPUTS: readonly (readonly [readonly string[], string, string])[] = [
    [
        [
            'owl-date-time',
            'owl-date-time-inline',
            'owl-date-time-calendar',
            'owl-date-time-multi-year-view',
        ],
        'multiyearOnly',
        'multiYearOnly',
    ],
];

/** The `exportAs` names of 22.2 that were swapped: `[element, old name, new name]` */
export const SWAPPED_EXPORT_AS: readonly (readonly [string, string, string])[] = [
    ['owl-date-time-month-view', 'owlYearView', 'ngxMonthView'],
    ['owl-date-time-year-view', 'owlMonthView', 'ngxYearView'],
];

/** The classes of the library, other than the ones that start with `owl-dt-` */
const CLASSES = ['owl-calendar-weeks', 'owl-hidden-accessible'];

/** The keys of the validation errors */
const ERROR_KEYS = [
    'owlDateTimeParse',
    'owlDateTimeMin',
    'owlDateTimeMax',
    'owlDateTimeFilter',
    'owlDateTimeRange',
    'owlRequiredDateTimeRange',
];

/** An error key, the identifiers that are such keys are renamed anywhere */
export function isErrorKey(name: string): boolean {
    return ERROR_KEYS.includes(name);
}

/** The names as the alternatives of a pattern, the longest first: a name may start with another one */
const anyOf = (names: readonly string[]) =>
    [...names].sort((a, b) => b.length - a.length).join('|');

/** The CSS variables of the animations, they had no prefix */
const CSS_VARIABLES: Readonly<Record<string, string>> = {
    '--container-enter-animation-duration': '--ngx-dt-enter-animation-duration',
    '--container-leave-animation-duration': '--ngx-dt-leave-animation-duration',
};

/** The classes, the CSS variables, the elements as selectors and the error keys, in any text */
const TOKENS = new RegExp(
    [
        `(?<![\\w-])(?:--)?owl-dt-`,
        `(?<![\\w-])(?:${anyOf(Object.keys(CSS_VARIABLES))})(?![\\w-])`,
        `(?<![\\w-])(?:${anyOf([...ELEMENTS, 'owl-date-time-calendar-body', ...CLASSES])})(?![\\w-])`,
        `(?<![\\w$])(?:${anyOf(ERROR_KEYS)})(?![\\w$])`,
        `(?<=\\[)(?:${anyOf(ATTRIBUTES)})(?=[\\]=~|^$*\\s])`,
    ].join('|'),
    'g',
);

/** The name of an element, an attribute, a class or an error key with `ngx` for `owl` */
export const toNgx = (name: string) => name.replace('owl', 'ngx');

/** Takes `ngx` for `owl` in the names of the library that a text has: a stylesheet, a string, a template */
export function renameTokens(text: string): string {
    return text.replace(TOKENS, token => CSS_VARIABLES[token] ?? toNgx(token));
}

/** The container of the dialog of 22.2 is `cdk-dialog-container` */
export const DIALOG_CONTAINER = 'owl-dialog-container';
