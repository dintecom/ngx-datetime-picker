# :date: :clock1: Angular Date/Time Picker

[![npm](https://img.shields.io/npm/v/@dintecom/ngx-datetime-picker.svg?maxAge=2592000&style=flat-square)](https://www.npmjs.com/package/@dintecom/ngx-datetime-picker)
[![npm](https://img.shields.io/npm/dm/@dintecom/ngx-datetime-picker.svg)](https://www.npmjs.com/package/@dintecom/ngx-datetime-picker)

**[Live demo](https://dintecom.github.io/ngx-datetime-picker/)**

## Breaking Changes

-   The modules (`OwlDateTimeModule`, `OwlNativeDateTimeModule`) are removed, the inputs are signal inputs and the options are set with `provideOwlDateTime`. See [MIGRATION_GUIDE.md](MIGRATION_GUIDE.md).
-   22.3.0 and later: Angular 22. The earlier 22.x.x: Angular 22 and 21.
-   21.x.x: Angular 21 and 20.
-   20.x.x: Angular 20 and 19.
-   19.x.x: Angular 19, for Angular 18 use 18.x.x.
-   18.x.x: Angular 18, for Angular 17 use 17.x.x.
-   17.x.x: Angular 17, for Angular 16–13 use 16.x.x.
-   14.x.x: Angular 13 and later, for View Engine use 13.x.x.
-   For Angular 8: https://github.com/DanielYKPan/date-time-picker

## Installation

The package needs Angular 22 with its forms, and the [Angular CDK](https://material.angular.io/cdk/categories)
of the same version:

```bash
npm install @dintecom/ngx-datetime-picker @angular/cdk
```

### Styles

Add the styles of the picker, in `styles.scss`:

```scss
@use '@dintecom/ngx-datetime-picker/assets/style/picker.min.css';
```

or in the `styles` of `angular.json`:

```json
"styles": [
    "node_modules/@dintecom/ngx-datetime-picker/assets/style/picker.min.css",
    "src/styles.scss"
]
```

The overlay styles of the CDK (`overlay-prebuilt.css`) are not needed: the CDK adds them itself.

## How to Use

### Application configuration

A date adapter is the only provider the library needs. Without it the picker throws
`No provider found for DateTimeAdapter`.

```typescript
import { bootstrapApplication } from '@angular/platform-browser';
import { provideOwlNativeDateTime } from '@dintecom/ngx-datetime-picker';
import { App } from './app/app';

bootstrapApplication(App, {
  providers: [
    provideOwlNativeDateTime(),
    //...
  ]
});
```

The options of the pickers are set with `provideOwlDateTime({...})`, see [Global options](#global-options).

Import the components and directives where they are used:

```typescript
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  OwlDateTime,
  OwlDateTimeTrigger,
  OwlDateTimeInput
} from '@dintecom/ngx-datetime-picker';

@Component({
  selector: 'app-example',
  imports: [
    ReactiveFormsModule,
    OwlDateTime,
    OwlDateTimeTrigger,
    OwlDateTimeInput
  ],
  template: `
    <input
      [formControl]="selectedDate"
      [owlDateTime]="dt1"
      [owlDateTimeTrigger]="dt1"
      placeholder="Date Time">
    <owl-date-time #dt1 />
  `
})
export class Example {
  readonly selectedDate = new FormControl<Date | null>(new Date());
}
```

An NgModule application adds the providers to its module and imports the components and directives
into the modules that use them.

### Basic Usage

A separate trigger button:

```html
<input [owlDateTime]="dt2" placeholder="Date Time" />
<span [owlDateTimeTrigger]="dt2"><i class="fa fa-calendar"></i></span>
<owl-date-time #dt2 />
```

The state is read as signals, `open()` and `close()` open and close the picker from the code:

```typescript
readonly picker = viewChild.required<OwlDateTime<Date>>('dt1');
readonly input = viewChild.required(OwlDateTimeInput);

isOpen = computed(() => this.picker().isOpen());
value = computed(() => this.input().currentValue());

openPicker(): void {
  this.picker().open();
}
```

### Keyboard

| Keys                                | Action                                                                                         |
| :---------------------------------- | :--------------------------------------------------------------------------------------------- |
| Alt + Down in the input             | opens the picker                                                                               |
| Escape, Alt + Up                    | close the popup; the dialog closes on Escape by its config                                     |
| the arrows                          | move by a day and a week in the month view, a month and 3 months in the year view, a year and a row in the multi-year view |
| Home, End                           | the first and the last day of the month, month of the year, year of the page                   |
| Page Up, Page Down                  | move by a month, a year or a page of years; with Alt by a year, 10 years or 10 pages           |
| Enter                               | selects the active date, month or year                                                         |
| Up, Down and the wheel in the timer | step the hours, the minutes and the seconds                                                    |

### Animation

The popup and the dialog animate their opening and closing, no animation providers are needed.
The durations are CSS variables of the container: `--container-enter-animation-duration` (400 ms by default)
and `--container-leave-animation-duration` (100 ms), `0` turns an animation off.

Where the animations of Angular are disabled, as in a `TestBed` by default, the picker opens and closes at once,
so `await fixture.whenStable()` waits for it.

## Zoneless Support

The library works without zone.js, the default of Angular, and with `provideZoneChangeDetection()`.

## Choose a date implementation

Provide one date adapter, or [write your own](#another-date-library):

-   `provideOwlNativeDateTime(formats?)` - the native JavaScript `Date`
-   `provideOwlUnixTimestampDateTime(formats?)` - milliseconds since Epoch (`number`)

Both work on any level: in the application config, in the `providers` of a route and of a component.

The formats are optional and partial: the ones given replace the default ones of the adapter
(`OWL_NATIVE_DATE_TIME_FORMATS`, `OWL_UNIX_TIMESTAMP_DATE_TIME_FORMATS`), the others stay.
A format of these adapters is `Intl.DateTimeFormatOptions`, their types are `OwlNativeDateTimeFormats`
and `OwlUnixTimestampDateTimeFormats`.

```typescript
provideOwlNativeDateTime({
  datePickerInput: { year: 'numeric', month: 'short', day: 'numeric' }
})
```

The input shows the value in the format of the `pickerType`: `fullPickerInput` for `both`, `timePickerInput`
for `timer`, and for `calendar` `datePickerInput`, `monthPickerInput` (`9/2026`) with `yearOnly`
or `yearPickerInput` (`2026`) with `multiyearOnly`. With `strictFormat`, the typed text is parsed by the same format.

A value, `min`, `max`, `startAt` and `endAt` of the native adapter are a `Date` or an ISO 8601 string:
`'2026-01-05'` and `'2026-01-05T10:30:00'` are in the local time, `'2026-01-05T10:30:00Z'` is in UTC.
The ones of the Unix timestamp adapter are numbers.

### Another date library

For Day.js, Moment.js, Luxon or another date library, write an adapter: a class that extends `DateTimeAdapter<T>`,
where `T` is the date type of the library. It takes the locale with `inject(OWL_DATE_TIME_LOCALE)` and passes it
to `setLocale()`. Provide it with its formats, typed with `OwlDateTimeFormats<TDisplay, TParse>`:

```typescript
providers: [
  { provide: DateTimeAdapter, useClass: DayjsDateTimeAdapter },
  { provide: OWL_DATE_TIME_FORMATS, useValue: DAYJS_DATE_TIME_FORMATS }
]
```

`NativeDateTimeAdapter` of this package is an example of an adapter.

## Properties for `owl-date-time`

The default of an input marked **global** comes from the [global options](#global-options).

| Name                 | Type                          | Default             | Description                                                                                                                                                                             |
| :------------------- | :---------------------------- | :------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pickerType`         | `both`, `calendar`, `timer`   | `both`              | What the picker shows: the calendar and the timer, the calendar only, the timer only.                                                                                                   |
| `pickerMode`         | `popup`, `dialog`             | `popup`, **global** | How the picker opens.                                                                                                                                                                   |
| `startView`          | `month`, `year`, `multi-years` | `month`            | The view the calendar starts in.                                                                                                                                                        |
| `yearOnly`           | boolean                       | `false`             | The calendar shows the year and multi-year views only, to select a month: the value is its first day. With `pickerType="calendar"` the input shows `monthPickerInput`.                  |
| `multiyearOnly`      | boolean                       | `false`             | The calendar shows the multi-year view only, to select a year: the value is January 1. With `pickerType="calendar"` the input shows `yearPickerInput`.                                  |
| `showCalendarWeeks`  | boolean                       | `false`, **global** | Whether the calendar shows the week numbers, by the rule of the region of the locale: the week 1 has January 1 for `en-US`, the first Thursday (ISO 8601) for `de` and `ru-RU`.         |
| `startAt`            | T/null                        | `null`              | The date the calendar opens at and the time the timer opens at. Without it, they are the ones of the value of the input.                                                                |
| `endAt`              | T/null                        | `null`              | The default time of the end of a range.                                                                                                                                                 |
| `firstDayOfWeek`     | number/null                   | `null`, **global**  | The first day of the week, from 0 (Sunday) to 6 (Saturday). `null` takes it from the locale.                                                                                            |
| `hideOtherMonths`    | boolean                       | `false`, **global** | Whether the dates of the other months at the start and the end of the month are hidden.                                                                                                 |
| `showSecondsTimer`   | boolean                       | `false`, **global** | Whether the timer shows the seconds.                                                                                                                                                    |
| `hour12Timer`        | boolean/null                  | `null`, **global**  | Whether the timer and the input have the 12-hour clock. `null` takes it from the locale: 12-hour for `en-US`, 24-hour for `ru-RU`. A format with its own `hour12` or `hourCycle` keeps its clock in the input, and the timer follows it when `hour12Timer` is `null`. |
| `stepHour`           | number                        | `1`, **global**     | Hours to change per step.                                                                                                                                                               |
| `stepMinute`         | number                        | `1`, **global**     | Minutes to change per step.                                                                                                                                                             |
| `stepSecond`         | number                        | `1`, **global**     | Seconds to change per step.                                                                                                                                                             |
| `wrapTimer`          | boolean                       | `false`, **global** | The hour, minute and second boxes go from the max to the min and back (59 → 0) instead of carrying over to the next hour or day.                                                        |
| `timerInputDebounce` | number                        | `750`, **global**   | Milliseconds the hour, minute and second boxes wait after typing before applying the value, `0` applies it at once.                                                                     |
| `scrollStrategy`     | ScrollStrategy                | blocks the scroll   | The [scroll strategy](https://material.angular.io/cdk/overlay/overview#scroll-strategies) of the open picker. **Global** for the popup, see [Dialog mode](#dialog-mode) for the dialog. |
| `lazyValidation`     | boolean                       | `false`, **global** | Range mode: correct an inverted range only on "Set" or when the other end is activated, not on every change.                                                                            |
| `disabled`           | boolean                       | the input's state   | Whether the picker is disabled. When not set, the picker follows the disabled state of its input.                                                                                       |
| `opened`             | boolean                       | `false`             | Opens and closes the picker. `isOpen()` gives its state.                                                                                                                                |
| `backdropClass`      | string/string[]               | `[]`, **global**    | Classes of the backdrop.                                                                                                                                                                |
| `panelClass`         | string/string[]               | `[]`, **global**    | Classes of the overlay pane.                                                                                                                                                            |

## Events for `owl-date-time`

| Event               | Value      | Emitted when                                                                  |
| :------------------ | :--------- | :---------------------------------------------------------------------------- |
| `pickerOpening`     | none       | the opening starts; `opening` is `true` until `afterPickerOpen`               |
| `beforePickerOpen`  | none       | the enter animation starts                                                    |
| `afterPickerOpen`   | none       | the enter animation is done: the picker is open                               |
| `pickerClosing`     | none       | the closing starts; `closing` is `true` until `afterPickerClosed`             |
| `beforePickerClose` | none       | the leave animation starts                                                    |
| `afterPickerClosed` | T/T[]/null | the leave animation is done: the picker is closed; gives the date or the dates selected in the picker, confirmed or not |
| `yearSelected`      | T          | a year is picked in the multi-year view; it is the selected date only with `multiyearOnly` |
| `monthSelected`     | T          | a month is picked in the year view; it is the selected date only with `yearOnly` |
| `dateSelected`      | T          | a date is selected in the calendar: a day, a month with `yearOnly`, a year with `multiyearOnly` |

## Properties for `input[owlDateTime]`

| Name                | Type                                      | Default             | Description                                                                                                                                                                                                                                                               |
| :------------------ | :---------------------------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `owlDateTime`       | `OwlDateTime<T>`                          | required            | The picker of the input.                                                                                                                                                                                                                                                  |
| `owlDateTimeFilter` | `(date: T \| null) => boolean`            | `null`              | Whether a date can be selected.                                                                                                                                                                                                                                           |
| `disabled`          | boolean                                   | `false`             | Whether the input is disabled. A form control disables it too, `isDisabled()` gives the state.                                                                                                                                                                            |
| `min`               | `<T>`                                     | `null`              | The minimum valid date time. With `strictFormat`: 1000-01-01 by default.                                                                                                                                                                                                  |
| `max`               | `<T>`                                     | `null`              | The maximum valid date time. With `strictFormat`: 9999-12-31 23:59:59 by default.                                                                                                                                                                                         |
| `selectMode`        | `single`, `range`, `rangeFrom`, `rangeTo` | `single`            | `single`: one value; `range`: a range of dates; `rangeFrom`: the input shows and the picker selects the 'from' of a range only; `rangeTo`: the same for the 'to'.                                                                                                         |
| `rangeSeparator`    | string                                    | `-`, **global**     | The text between the 'from' and the 'to' in the input, in the range modes.                                                                                                                                                                                                |
| `strictFormat`      | boolean                                   | `false`, **global** | The typed text is parsed by the display format of the locale, e.g. `13.02.2026, 13:05` for `ru-RU`, with a year from 1000 to 9999. Any other text gets the `owlDateTimeParse` error and the model gets `null`. Also limits `min` and `max` to years 1000–9999 by default. |
| `required`          | boolean                                   | `false`             | Range modes: both ends are required.                                                                                                                                                                                                                                      |
| `value`             | T/null                                    | not set             | The value of the single mode, without a form. `currentValue()` gives the value in use.                                                                                                                                                                                    |
| `values`            | T[]                                       | not set             | The values of the range modes, without a form. `currentValues()` gives the values in use.                                                                                                                                                                                 |

## Events for `input[owlDateTime]`

Both give an `OwlDateTimeInputEvent<T>`: `source` the directive, `value` the value, `input` the input element.

| Event            | Emitted when                                                                     |
| :--------------- | :------------------------------------------------------------------------------- |
| `dateTimeChange` | the value is committed: the `change` event of the input, or a value confirmed in the picker |
| `dateTimeInput`  | the value changes: on typing, or a value confirmed in the picker                 |

### Validation

The input validates its form control:

| Error                      | When                                                                |
| :------------------------- | :------------------------------------------------------------------ |
| `owlDateTimeParse`         | the typed text is not a date, the model is `null`                   |
| `owlDateTimeMin`           | the value, or the 'from' of a complete range, is before `min`       |
| `owlDateTimeMax`           | the value, or the 'to' of a complete range, is after `max`          |
| `owlDateTimeFilter`        | single mode: the value does not pass `owlDateTimeFilter`            |
| `owlDateTimeRange`         | range modes: the 'from' is after the 'to'                           |
| `owlRequiredDateTimeRange` | range modes with `required`: the 'from' or the 'to' is missing      |

A text that is not a date gives `owlDateTimeParse` together with `required` of `Validators.required`,
as the model is `null`: show the message of `owlDateTimeParse` first.

## Properties for `[owlDateTimeTrigger]`

| Name                 | Type             | Default            | Description                                                                        |
| :------------------- | :--------------- | :----------------- | :--------------------------------------------------------------------------------- |
| `owlDateTimeTrigger` | `OwlDateTime<T>` | `null`             | The picker the trigger opens.                                                      |
| `disabled`           | boolean          | the picker's state | Whether the trigger is disabled. When not set, it follows the state of the picker. |

## Properties for `owl-date-time-inline`

The inline picker has the inputs of `owl-date-time` that do not concern the popup and the dialog:
`pickerType`, `startView`, `yearOnly`, `multiyearOnly`, `showCalendarWeeks`, `startAt`, `endAt`, `firstDayOfWeek`,
`hideOtherMonths`, `showSecondsTimer`, `hour12Timer`, `stepHour`, `stepMinute`, `stepSecond`, `wrapTimer`,
`timerInputDebounce` and `lazyValidation`, with the same global options. And these:

| Name                | Type                                      | Default  | Description                                                                           |
| :------------------ | :---------------------------------------- | :------- | :------------------------------------------------------------------------------------ |
| `disabled`          | boolean                                   | `false`  | Whether the picker is disabled: its buttons, timer inputs and days are disabled. A form control disables it too. |
| `owlDateTimeFilter` | `(date: T \| null) => boolean`            | `null`   | Whether a date can be selected.                                                       |
| `min`               | `<T>`                                     | `null`   | The minimum valid date time.                                                          |
| `max`               | `<T>`                                     | `null`   | The maximum valid date time.                                                          |
| `selectMode`        | `single`, `range`, `rangeFrom`, `rangeTo` | `single` | The select mode, as of `input[owlDateTime]`.                                          |
| `value`             | T/null                                    | not set  | The value of the single mode, without a form. `selected()` gives the value in use.    |
| `values`            | T[]                                       | not set  | The values of the range modes, without a form. `selecteds()` gives the values in use. |

It has the `yearSelected`, `monthSelected` and `dateSelected` events of `owl-date-time`.
It gives a selected value through the forms only: `ngModel` or a form control.

## Global options

`provideOwlDateTime` works on any level: in the application config, in the `providers` of a route and of a component.
The options of a level go over the ones of the level above, so a level gives only what it changes.
An input set on the element wins over all of them.

```typescript
// app.config.ts
providers: [
    provideOwlNativeDateTime(),
    provideOwlDateTime({ strictFormat: true, hour12Timer: true, firstDayOfWeek: 1 }),
]

// A route: strictFormat stays true for its pages
{
    path: 'reports',
    providers: [provideOwlDateTime({ stepMinute: 15 })],
    loadComponent: () => import('./reports.page').then(m => m.ReportsPage),
}

// A component: for the pickers inside it
@Component({
    providers: [provideOwlDateTime({ pickerMode: 'dialog' })],
})
export class ReportsPage {}
```

```html
<!-- One picker -->
<owl-date-time [stepMinute]="1" />
```

| Option               | Type                                        | Default           | Inputs it is the default of                                                              |
| :------------------- | :------------------------------------------ | :---------------- | :--------------------------------------------------------------------------------------- |
| `multiYear`          | `{ yearsPerRow: number, yearRows: number }` | `3` and `7`       | The grid of the multi-year view, no input. Either of the two numbers can be given alone. |
| `strictFormat`       | boolean                                     | `false`           | `strictFormat` of `input[owlDateTime]`                                                   |
| `rangeSeparator`     | string                                      | `-`               | `rangeSeparator` of `input[owlDateTime]`                                                 |
| `pickerMode`         | `popup`, `dialog`                           | `popup`           | `pickerMode` of `owl-date-time`                                                          |
| `panelClass`         | string/string[]                             | `[]`              | `panelClass` of `owl-date-time`                                                          |
| `backdropClass`      | string/string[]                             | `[]`              | `backdropClass` of `owl-date-time`                                                       |
| `scrollStrategy`     | `() => ScrollStrategy`                      | blocks the scroll | `scrollStrategy` of `owl-date-time`, for the popup. A factory, `inject()` works in it.   |
| `lazyValidation`     | boolean                                     | `false`           | `lazyValidation` of `owl-date-time` and `owl-date-time-inline`                           |
| `firstDayOfWeek`     | number/null                                 | `null` (locale)   | `firstDayOfWeek` of the pickers, the calendar and the month view                         |
| `hideOtherMonths`    | boolean                                     | `false`           | `hideOtherMonths` of the pickers, the calendar and the month view                        |
| `showCalendarWeeks`  | boolean                                     | `false`           | `showCalendarWeeks` of the pickers, the calendar and the month view                      |
| `hour12Timer`        | boolean/null                                | `null` (locale)   | `hour12Timer` of the pickers, the timer and `owl-hour-input`                             |
| `showSecondsTimer`   | boolean                                     | `false`           | `showSecondsTimer` of the pickers and the timer                                          |
| `stepHour`           | number                                      | `1`               | `stepHour` of the pickers and the timer, `step` of `owl-hour-input`                      |
| `stepMinute`         | number                                      | `1`               | `stepMinute` of the pickers and the timer                                                |
| `stepSecond`         | number                                      | `1`               | `stepSecond` of the pickers and the timer                                                |
| `wrapTimer`          | boolean                                     | `false`           | `wrapTimer` of the pickers and the timer, `wrap` of the timer box                        |
| `timerInputDebounce` | number                                      | `750`             | `timerInputDebounce` of the pickers and the timer, `inputDebounce` of the timer box      |

```typescript
provideOwlDateTime({
    scrollStrategy: () => inject(Overlay).scrollStrategies.reposition(),
})
```

`OWL_DATE_TIME_OPTIONS` is the token of the options, for code that reads the options in use.

## Dialog mode

With `pickerMode="dialog"` the picker opens in a [CDK dialog](https://material.angular.io/cdk/dialog/overview)
that has the `owl-dt-dialog` class on its pane.

The dialog follows the dialog config of the project, the `DEFAULT_DIALOG_CONFIG` token of the CDK:
closing with Escape and with a backdrop click, closing on navigation, restoring the focus, the scroll strategy.
The picker sets only:

-   the classes: the ones of the config, `owl-dt-dialog`, the ones of the `panelClass` and `backdropClass` inputs;
-   the scroll strategy, when the `scrollStrategy` input is set;
-   `autoFocus: false`, the picker focuses its active date itself.

The `panelClass` is on the overlay pane, in the popup and in the dialog alike. The surface of the picker
is the `.owl-dt-container` element in the pane, the enter and leave animations play on it: give a border,
a shadow or a background to `.my-panel .owl-dt-container`, not to `.my-panel`, so that they animate with the picker.

The picker does not read `MAT_DIALOG_DEFAULT_OPTIONS`, the defaults of the dialogs of Angular Material.

Escape and a backdrop click play the leave animation of the picker before the dialog closes, navigation closes it at once.
A `closePredicate` of the config is kept: the picker asks it before it closes the dialog on Escape and a backdrop click.

The calendar of the dialog is `--owl-dt-dialog-width` wide, `58vh` in the landscape orientation and `80vw`
in the portrait one, between 250px and 750px.

## Localization and DateTime Format

The locale is `OWL_DATE_TIME_LOCALE`, the `LOCALE_ID` of the application by default.
The formats are `OWL_DATE_TIME_FORMATS`, see [Choose a date implementation](#choose-a-date-implementation).

### Calendar and digits

The picker shows the Gregorian calendar with the names and the digits of the locale: `۲۰۲۶/۲/۱۳` and `فوریه`
in `fa`, `١٣‏/٢‏/٢٠٢٦` in `ar-EG`. The days, the years, the week numbers and the timer are in these digits.
The input with `strictFormat` and the timer take them typed, as the Latin ones. A locale such as
`ar-EG-u-nu-latn` gives the Latin digits.

### First day of the week

The first day of the week of the locale comes from the week info of `Intl.Locale` (`getWeekInfo()`).
A locale without a region takes the likely region of its language: `en` is `en-US`, Sunday.
A browser without `getWeekInfo()` starts the week on Sunday.

### Labels

The labels of the picker (the buttons and the labels for screen readers) are in `OwlDateTimeIntl`.
They are a signal, `labels`, of the type `OwlDateTimeLabels`. Translate them with a subclass, on any level:

```typescript
@Injectable()
export class FrenchIntl extends OwlDateTimeIntl {
  override readonly labels = signal({
    ...OWL_DATE_TIME_DEFAULT_LABELS,
    cancelBtnLabel: 'Annuler',
    setBtnLabel: 'Valider'
  });
}

// providers: [{ provide: OwlDateTimeIntl, useClass: FrenchIntl }]
```

Change them while the application runs, e.g. with the language; the open pickers show the new labels at once:

```typescript
const intl = inject(OwlDateTimeIntl);
intl.labels.set(FRENCH_LABELS); // all the labels of a language, OwlDateTimeLabels
intl.labels.update(labels => ({ ...labels, cancelBtnLabel: 'Annuler' }));
```

`hour12AMLabel` and `hour12PMLabel` are `null` by default: the AM/PM button takes the names of the locale,
as the input does (`AM` and `PM` for `en-US`, `ص` and `م` for `ar-EG`). Labels given for them replace these names.

## Development

```bash
npm start          # the demo, at http://localhost:4200
npm test           # the tests of the library
npm run lint
npm run build:lib  # the package, in dist/picker
npm run build:css  # its styles, after build:lib
```

The demo is the application in `src`: a file in `src/app/demos` for each tab.

## License

MIT

## Author

Maintained and updated by Artem Tarasov, original implementation by Daniel Pan and Daniel Moncada
