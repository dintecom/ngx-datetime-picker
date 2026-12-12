# Migration Guide

This release renames the prefix `Owl` to `Ngx`, removes the NgModules and the deprecated provider functions,
moves the inputs to signal inputs and sets the options of the pickers with one function, `provideNgxDateTime`, on any level.

## Automatic migration

```bash
ng update @dintecom/ngx-datetime-picker
```

The update from 22.3.x and earlier changes the TypeScript code, the templates and the stylesheets of the application:

- the `Owl` names of this library to the `Ngx` ones, see [The Ngx prefix](#the-ngx-prefix). Only the names
  of this library change, `owl-carousel` and the like stay;
- `OwlDateTimeModule` to `NgxDateTime, NgxDateTimeTrigger, NgxDateTimeInput, NgxDateTimeInline`,
  `OwlNativeDateTimeModule` to `provideNgxNativeDateAdapter()` in the `providers` of the same decorator
  or `TestBed` config, `importProvidersFrom()` of them too;
- the classes, the functions and the tokens of the tables below that have a replacement, and the `(change)`,
  `(select)`, `(pickerClosing)`, `multiyearOnly`, `multi-years`, the `pickerType` values, `fullPickerInput` and swapped `exportAs` names
  of [Renamed and changed](#renamed-and-changed);
- the providers that are not needed any more (`provideOwlDateTime()` without options, `provideOwlDialog()` …)
  are taken out of their arrays, and the removed `strictFormat` out of the templates and the options;
- `picker.min.css` is taken out of the `styles` of `angular.json` and out of the `@use` and `@import`
  of the stylesheets, see [Styles](#styles).

Where it cannot change the TypeScript code, it leaves a comment `TODO(@dintecom/ngx-datetime-picker)` and counts it
in its output. It also lists the files that name `owl-dialog-container`, see [Dialog mode](#dialog-mode).

Changed by hand:

- the imports of `NgxCalendar`, `NgxTimer`, `NgxHourInput` and the views, where a template uses their elements
  through `OwlDateTimeModule`;
- the code that reads or sets the inputs and the state, see [Signal inputs](#signal-inputs);
- the removed outputs and the type parameters of [Renamed and changed](#renamed-and-changed), and the code that reads
  `picker.multiyearOnly()` or subscribes to `picker.pickerClosing`, and the `pickerType` values that the migration
  does not recognize in the TypeScript code: it changes the ones of a `pickerType` property, of a variable or
  a signal of the type `PickerType` and of a comparison with `pickerType()`;
- a date adapter of your own, see [Adapters](#adapters), and the labels, see [Labels](#labels).

## The Ngx prefix

| Before                                                                                                                                 | After                                                                                                      |
| :------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------- |
| `OwlDateTime`, `OwlDateTimeInput` and the other classes and types                                                                      | `NgxDateTime`, `NgxDateTimeInput` …                                                                        |
| `OWL_DATE_TIME_OPTIONS` and the other tokens                                                                                           | `NGX_DATE_TIME_OPTIONS` …                                                                                  |
| `provideOwlDateTime()` and the other provider functions                                                                                | `provideNgxDateTime()` …                                                                                   |
| `<owl-date-time>`, `<owl-date-time-inline>` and the other elements                                                                     | `<ngx-date-time>`, `<ngx-date-time-inline>` …                                                              |
| `[owlDateTime]`, `[owlDateTimeTrigger]`, `owlDateTimeFilter`                                                                           | `[ngxDateTime]`, `[ngxDateTimeTrigger]`, `ngxDateTimeFilter`                                               |
| `#picker="owlDateTime"` and the other `exportAs` names                                                                                 | `#picker="ngxDateTime"` …                                                                                  |
| the classes `owl-dt-*`, `owl-calendar-weeks`, `owl-hidden-accessible`                                                                  | `ngx-dt-*`, `ngx-calendar-weeks`, `ngx-hidden-accessible`                                                  |
| the CSS variable `--owl-dt-dialog-width`                                                                                               | `--ngx-dt-dialog-width`                                                                                    |
| `--container-enter-animation-duration`, `--container-leave-animation-duration`                                                         | `--ngx-dt-enter-animation-duration`, `--ngx-dt-leave-animation-duration`                                   |
| the types `DateView`, `DateViewType`, `PickerType`, `PickerMode`, `SelectMode`, `CalendarCell`                                         | `NgxCalendarView`, `NgxCalendarView`, `NgxPickerType`, `NgxPickerMode`, `NgxSelectMode`, `NgxCalendarCell` |
| the errors `owlDateTimeParse`, `owlDateTimeMin`, `owlDateTimeMax`, `owlDateTimeFilter`, `owlDateTimeRange`, `owlRequiredDateTimeRange` | `ngxDateTimeParse`, `ngxDateTimeMin` …                                                                     |

The names in the rest of this guide are the ones before and after this release: `OwlDateTimeComponent` is `NgxDateTime`.

## Providers

The library needs a date adapter only. `provideNgxDateTime` is for the options, it is not required.

**Before:**

```typescript
@NgModule({
    imports: [OwlDateTimeModule, OwlNativeDateTimeModule],
})
export class AppModule {}

// or
bootstrapApplication(AppComponent, {
    providers: [
        provideOwlDateTime(),
        provideOwlNativeDateTime(),
        provideOwlDateTimeOptions({ multiYear: { yearRows: 5 } }),
    ],
});
```

**After:**

```typescript
bootstrapApplication(AppComponent, {
    providers: [provideNgxNativeDateAdapter(), provideNgxDateTime({ multiYear: { yearRows: 5 } })],
});
```

The components and directives are standalone: import `NgxDateTime`, `NgxDateTimeInput`,
`NgxDateTimeTrigger`, `NgxDateTimeInline` and the others where they are used.

Their classes have no type suffix:

| Before                        | After                |
| :---------------------------- | :------------------- |
| `OwlDateTimeComponent`        | `NgxDateTime`        |
| `OwlDateTimeInlineComponent`  | `NgxDateTimeInline`  |
| `OwlDateTimeInputDirective`   | `NgxDateTimeInput`   |
| `OwlDateTimeTriggerDirective` | `NgxDateTimeTrigger` |
| `OwlCalendarComponent`        | `NgxCalendar`        |
| `OwlMonthViewComponent`       | `NgxMonthView`       |
| `OwlYearViewComponent`        | `NgxYearView`        |
| `OwlMultiYearViewComponent`   | `NgxMultiYearView`   |
| `OwlCalendarBodyComponent`    | `NgxCalendarBody`    |
| `OwlTimerComponent`           | `NgxTimer`           |
| `OwlTimerBoxComponent`        | `NgxTimerBox`        |
| `OwlHourInputComponent`       | `NgxHourInput`       |

The selectors take the `ngx` prefix, see [The Ngx prefix](#the-ngx-prefix). The `exportAs` names, the inputs
and the outputs that changed are in [Renamed and changed](#renamed-and-changed).

| Removed                                                                                                                          | Use instead                                                                 |
| :------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------- |
| `OwlDateTimeModule`                                                                                                              | the standalone components and directives                                    |
| `OwlNativeDateTimeModule`, `owlNativeDateTimeProviders()`                                                                        | `provideNgxNativeDateAdapter()`                                             |
| `provideOwlNativeDateTimeWithFormats(formats)`, `owlNativeDateTimeProvidersWithFormats(formats)`                                 | `provideNgxNativeDateAdapter(formats)`                                      |
| `provideOwlUnixTimestampDateTimeWithFormats(formats)`                                                                            | `provideNgxUnixTimestampAdapter(formats)`                                   |
| `provideOwlDateTime()` without options, `owlDateTimeProviders()`, `provideOwlDialog()`                                           | nothing                                                                     |
| `provideOwlDateTimeOptions(options)`                                                                                             | `provideNgxDateTime(options)`                                               |
| `OptionsTokens.all`, `OptionsTokens.multiYear`                                                                                   | `NGX_DATE_TIME_OPTIONS`, the grid of the multi-year view is its `multiYear` |
| `Options`, `DefaultOptions`                                                                                                      | `NgxDateTimeOptions`, `NgxDateTimePartialOptions`                           |
| `OWL_DATE_TIME_LOCALE_PROVIDER`                                                                                                  | nothing, `NGX_DATE_TIME_LOCALE` defaults to `LOCALE_ID`                     |
| `OWL_DATETIME_VALUE_ACCESSOR`, `OWL_DATETIME_VALIDATORS`, `optionsProviders`, `defaultOptionsFactory`, `multiYearOptionsFactory` | nothing                                                                     |

The adapter functions return `Provider[]`, so they work in the `providers` of a component too.
Their formats are partial: give only the formats to change, the others are the default ones of the adapter.
The adapters that write the texts with `Intl` share the formats: `NgxIntlFormats` takes
`Intl.DateTimeFormatOptions`, the defaults are `NGX_INTL_FORMATS`. `NgxDateTimeFormats` is generic,
`NgxDateTimeFormats<TDisplay>`.

The adapters are named after their dates, as in Angular Material:

| Before                                                        | After                                     |
| :------------------------------------------------------------ | :---------------------------------------- |
| `NativeDateTimeAdapter`                                       | `NativeDateAdapter`                       |
| `UnixTimestampDateTimeAdapter`                                | `UnixTimestampAdapter`                    |
| `OWL_NATIVE_DATE_TIME_FORMATS`                                | `NGX_INTL_FORMATS`                        |
| `OWL_UNIX_TIMESTAMP_DATE_TIME_FORMATS`                        | `NGX_INTL_FORMATS`                        |
| `OwlNativeDateTimeFormats`, `OwlUnixTimestampDateTimeFormats` | `NgxIntlFormats`                          |
| `provideOwlNativeDateTime(formats)`                           | `provideNgxNativeDateAdapter(formats)`    |
| `provideOwlUnixTimestampDateTime(formats)`                    | `provideNgxUnixTimestampAdapter(formats)` |

The new `provideNgxIsoStringAdapter()` takes the ISO 8601 strings of a backend as the values, and the directives
`ngxNativeDateAdapter`, `ngxUnixTimestampAdapter` and `[ngxIsoStringAdapter]` give an adapter to the pickers
of an element. `provideNgxAdapter()` makes such a directive for an adapter of your own, and `[ngxFormats]` changes
the formats of an element: see the README.

## Options

`provideNgxDateTime(options)` works in the application config, in the `providers` of a route and of a component.
Each level gives only what it changes, the rest comes from the level above. An input set on the element wins.

More inputs have a global option now: `pickerMode`, `panelClass`, `backdropClass`, `rangeSeparator`,
`firstDayOfWeek`, `hideOtherMonths`, `showCalendarWeeks`, `hour12Timer`, `showSecondsTimer`, `stepHour`,
`stepMinute`, `stepSecond`. See [Global options](README.md#global-options).

The `scrollStrategy` option is a factory, `inject()` works in it:

```typescript
provideNgxDateTime({
    scrollStrategy: () => inject(Overlay).scrollStrategies.reposition(),
});
```

## Dialog mode

`pickerMode="dialog"` opens a CDK dialog. It follows the `DEFAULT_DIALOG_CONFIG` of the project, its container
is `cdk-dialog-container` instead of `owl-dialog-container`. It plays the leave animation of the picker
before it closes.
The dialog is as large as the popup, `--ngx-dt-dialog-width` is `18.5em` instead of `58vh` or `80vw`;
on a phone it takes the whole screen.
See [Dialog mode](README.md#dialog-mode).

## Styles

The components bring their styles: `assets/style/picker.min.css` is gone, nothing is added to the styles
of the application. The colors, the corners and the font are CSS variables, the tokens of
[Theming](README.md#theming): a theme sets them instead of rules for the classes of the picker.

- The styles of the picker come after the global styles of the application: a rule of the application for
  a class of the picker needs one class more than the rule of the picker, or a token.
- The popup and the inline picker have round corners, `container-shape`; the dialog `4px` instead of `2px`.
- The text of the popup is `on-surface`, it does not take the color of the page. The inputs of the timer
  have no background, their frame turns `primary` with the focus.
- A button or a date lights up with the focus of the keyboard, not after a click (`:focus-visible`).
- The frame of an input of the timer is `.ngx-dt-timer-field`, an element around `.ngx-dt-timer-input`: the input
  itself has no border and no background.
- `ngx-dt-trigger-disabled` is not styled: the trigger is an element of the application. A disabled
  button trigger is `:disabled` itself.

## Signal inputs

The bindings of the inputs in the templates stay. The code that reads or sets the inputs and the state changes:

| Before                                          | After                                                                      |
| :---------------------------------------------- | :------------------------------------------------------------------------- |
| `picker.opened`                                 | `picker.isOpen()`                                                          |
| `picker.opened = true`, `picker.open()`         | `picker.open()`, or the `[opened]` binding                                 |
| `picker.disabled`                               | `picker.isDisabled()`                                                      |
| `picker.startAt`                                | `picker.startDate()` (the input `startAt()`, or the value)                 |
| `picker.selected`, `picker.selecteds`           | `picker.selected()`, `picker.selecteds()`                                  |
| `picker.pickerType`, `picker.pickerMode` …      | `picker.pickerType()`, `picker.pickerMode()` …                             |
| `input.value`, `input.values`                   | `input.currentValue()`, `input.currentValues()`                            |
| `input.dtPicker`                                | `input.ngxDateTime()`                                                      |
| `input.min`, `input.max`                        | `input.minDate()`, `input.maxDate()` (narrowed to the years of the format) |
| `input.disabled = true`                         | the `[disabled]` binding, or a form control                                |
| `input.disabledChange`, `picker.disabledChange` | the `isDisabled()` signals                                                 |
| `trigger.disabled`                              | `trigger.isDisabled()`                                                     |
| `calendar.currentView = view`                   | `calendar.setView(view)`; `calendar.currentView()` reads it                |
| `inline.value`, `inline.values`                 | `inline.selected()`, `inline.selecteds()`                                  |

An input is set through its binding in the template, or with `componentRef.setInput()`.

## Renamed and changed

| Before                                                                                                                                                                                                                               | After                                                                                                                                               |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------- |
| `#view="owlYearView"` on `owl-date-time-month-view`, `"owlMonthView"` on `owl-date-time-year-view` (they were swapped)                                                                                                               | `"ngxMonthView"` on the month view, `"ngxYearView"` on the year view                                                                                |
| `(change)` of `owl-date-time-year-view` and `owl-date-time-multi-year-view`                                                                                                                                                          | `(selectedChange)`                                                                                                                                  |
| `(select)` of `[owl-date-time-calendar-body]`                                                                                                                                                                                        | `(selectedValueChange)`                                                                                                                             |
| `enum DateView`, `DateView.MULTI_YEARS`, `'multi-years'`                                                                                                                                                                             | the constant object `NgxCalendarView`, `NgxCalendarView.MULTI_YEAR`, `'multi-year'`; `'month'`, `'year'` and `'multi-year'` work as `startView` too |
| `multiyearOnly` of `owl-date-time`, `owl-date-time-inline`, the calendar and the multi-year view                                                                                                                                     | `multiYearOnly`                                                                                                                                     |
| `(pickerClosing)` of `owl-date-time`, emitted at the same moment as `(beforePickerClose)`                                                                                                                                            | removed: `(beforePickerClose)`                                                                                                                      |
| `pickerType` `'both'`, `'calendar'`, `'timer'`                                                                                                                                                                                       | `'dateTime'`, `'date'`, `'time'`, as `kind` of the ISO 8601 strings adapter and the formats                                                         |
| the format `fullPickerInput`                                                                                                                                                                                                         | `dateTimePickerInput`                                                                                                                               |
| `picker.confirmSelectedChange.emit(value)`, `input.valueChange.emit(value)`                                                                                                                                                          | they are `Subject`s: `.next(value)`                                                                                                                 |
| `(beforePickerOpen)` and `(afterPickerOpen)` gave `null`                                                                                                                                                                             | they give nothing                                                                                                                                   |
| `(afterPickerClosed)` gave `[]` in the single mode without a value                                                                                                                                                                   | it gives `null`                                                                                                                                     |
| `(dateTimeChange)`, `(dateTimeInput)` typed as `any`                                                                                                                                                                                 | `NgxDateTimeInputEvent<T>`                                                                                                                          |
| the members that the templates of the calendar, its views, the timer, the timer box and the hour input use: `timer.setHourValue()`, `timer.upHourEnabled()`, `timerBox.upBtnClicked()`, `calendar.toggleViews()`, `monthView.days` … | removed from the public API: they are not for the code of an application                                                                            |
| `owl-date-time-timer-box` without `[min]` and `[max]`                                                                                                                                                                                | they are required inputs                                                                                                                            |
| `(selectedChange)` of `owl-date-time-month-view` typed as `T \| null`                                                                                                                                                                | `NgxDateTimeFields`, never `null`: it always gives the selected date                                                                                |
| `(userSelection)` of `owl-date-time-month-view` and `owl-date-time-calendar`, `(keyboardEnter)` of `owl-date-time-year-view` and `owl-date-time-multi-year-view`                                                                     | removed: `(selectedChange)` follows a selection                                                                                                     |
| the dates of `owl-date-time-calendar`, its views and `owl-date-time-timer` were dates of the adapter (`T`)                                                                                                                           | `NgxDateTimeFields`, the date and time on the clock: their inputs take them and their outputs give them, see [Adapters](#adapters)                  |
| `OwlCalendar<T>`, `OwlMonthView<T>`, `OwlYearView<T>`, `OwlMultiYearView<T>`, `OwlTimer<T>`                                                                                                                                          | they have no type parameter                                                                                                                         |
| `picker.dateTimeChecker()`, `selectYear()`, `selectMonth()` and `selectDate()` took a date of the adapter                                                                                                                            | they take `NgxDateTimeFields`                                                                                                                       |

The popup is created on each opening, so it takes the `panelClass`, `backdropClass` and `scrollStrategy`
of the picker as they are at that moment. Before, it kept the ones of the first opening.

The popup opens below or above the input, at its start or its end, as the datepicker of Material, and keeps its side
while the page scrolls with the `reposition` scroll strategy. A popup that fits nowhere is pushed into the viewport,
8px from its edges. Before, such a popup was put over the input, and it jumped between the positions on a scroll.

Without `firstDayOfWeek`, the week starts on the day of the locale from the week info of `Intl.Locale`
(`getWeekInfo()`: Chrome and Edge 130, Safari 17, Firefox 153 and Firefox ESR 153). The locale data of Angular
(`registerLocaleData`) is not read for it any more. A locale without a region takes the likely region of its language:
`en` is `en-US`, Sunday.

The week numbers of `showCalendarWeeks` follow the rule of the region of the locale: the week 1 is the week
of January 1 for `en-US`, the one of the first Thursday (ISO 8601) for `de` and `ru-RU`. A number belongs to
the row as it starts. Before, the numbers were the ISO 8601 weeks of the first day of a row, one less than the
week of most of the row when it started on Sunday.

`hour12AMLabel` and `hour12PMLabel` of the labels are `null` by default: the AM/PM button takes the names
of the locale. Before, they were `AM` and `PM` for any locale.

The input of a calendar picker (`pickerType="date"`) with `yearOnly` shows the month (`9/2026`), the one
with `multiYearOnly` the year (`2026`): the new formats `monthPickerInput` and `yearPickerInput`. Before, it showed the date.
The formats of a custom adapter may have none of them, the input shows `datePickerInput` then.

A month picked with `yearOnly` is its first day, a year picked with `multiYearOnly` is January 1, at 00:00 when
the picker has no timer: as a typed month (`9/2026`). Before, they took the day and the time
of the current value, or of today.

Without `showSecondsTimer`, a time that the calendar or the timer sets has 0 seconds, as a typed time.
Before, it kept the seconds of the value, which the picker did not show.

`ngx-hour-input` takes a typed hour as it is in the 24-hour mode. Before, it added 12 to an hour
typed in the afternoon in this mode too.

`hour12Timer` is `null` by default: the timer takes the clock of the locale, the 12-hour one for `en-US`.
Before, it was `false`, the 24-hour timer for any locale. Set `hour12Timer: false` in `provideNgxDateTime`
to keep it. A set `hour12Timer` sets the clock of the input too: `22:30` with `false`, `10:30 PM` with `true`.
Before, the input took the clock of the locale. A format with its own `hour12` or `hourCycle` keeps its clock,
and the timer follows it when `hour12Timer` is not set.

A disabled `ngx-date-time-inline` disables its buttons, the inputs of its timer and its days: it takes no clicks,
keys or focus. Before, its calendar and timer still moved, only the value stayed.

The native adapters write the dates in the calendar of the picker, the Gregorian one by default: `۲۰۲۶/۲/۱۳`
in `fa`. Before, `fa` and `th` showed the Persian and the Buddhist calendars over a Gregorian one.
Another calendar is given by the `ngxIntlCalendar` directive or `provideNgxIntlCalendar()`, see
[Calendars](README.md#calendars).

The days and the years of the calendar, the week numbers and the timer are written in the digits of the locale,
as the input: `١٣` in `ar-EG`. The timer takes them typed, as the Latin ones. Before, they were Latin.

The arrows of the timer step over the hour the clock skips when the summer time starts: an hour down from 03:15
is 01:15 on the day the clock skips 02:00 to 03:00. Before, it stayed at 03:15.

The `min` and `max` attributes of the input are the date and time on the clock: `2026-02-13T09:05:00`.
Before, they were in UTC, with the milliseconds.

The Unix timestamp adapter takes `0` (January 1, 1970, 00:00 UTC) as a date: the input shows it, `min` and `max`
of `0` validate. Before, it was no value. A typed text that is not a date gets `ngxDateTimeParse` with this adapter
too: before, it got no error.

With the native adapter, an ISO 8601 date without a time given in code (`'2026-01-05'`, as a value, `min` or `max`)
is the local midnight, as a time without an offset is the local time. Before, it was the midnight in UTC:
January 4 west of UTC.

A keyboard event made in code, as in a test, must have the `key` (`'ArrowLeft'`, `'Enter'`, `'Escape'`):
the picker does not read the deprecated `keyCode` any more.

## Typed text

The `strictFormat` input and option are removed: the input always reads the typed text by the format it shows
the value in, as it did with `strictFormat`. Before, without it, the input took any text that the native `Date` reads
(`Jan 16 2024`), and read `01.02.2026` as January 2 in any locale. Such a text gets the `ngxDateTimeParse` error now.

The years that the input takes come from its format: 1000–9999 for `year: 'numeric'`, the hundred years around
the current one for `year: '2-digit'`, any year for a format without one, as the one of a time.
A value out of them gets `ngxDateTimeMin` or `ngxDateTimeMax`, and the picker gives no such date.
`min` and `max` only narrow them: before, a `min` of the year 500 with `strictFormat` let the picker give a date
that the input could not read back.

A 2-digit year is read as the year of that hundred. Before, it was the year closest to the one of the value.

## Adapters

The picker works with the date and time on the clock, `NgxDateTimeFields`: `year`, `month` (0 is January), `date`,
`hours`, `minutes` and `seconds`, all of them required. It counts the days, the months and the time itself, in the
Gregorian calendar. An adapter turns a date of its type into them and back, so an adapter of your own is written anew.
See [Another date library](README.md#another-date-library) and [Time zones](README.md#time-zones).

| Before                                                                                                                                                                                                                                                                             | After                                                                                                                                                                                                                |
| :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getYear()`, `getMonth()`, `getDate()`, `getHours()`, `getMinutes()`, `getSeconds()`, `clone()`                                                                                                                                                                                    | `toFields(date)`                                                                                                                                                                                                     |
| `createDate()`, `setHours()`, `setMinutes()`, `setSeconds()`                                                                                                                                                                                                                       | `fromFields(fields, previous?)`                                                                                                                                                                                      |
| `isValid()`, `isDateInstance()`, `getValidDateOrNull()`, `invalid()`                                                                                                                                                                                                               | `deserialize(value)`: a valid date of any value, `null` for what is not one                                                                                                                                          |
| `getDay()`, `getTime()`, `getNumDaysInMonth()`, `differenceInCalendarDays()`, `addCalendarYears()`, `addCalendarMonths()`, `addCalendarDays()`, `compare()`, `compareYear()`, `isEqual()`, `isSameDay()`, `clampDate()`, `toIso8601()`, `firstDayOfTheWeek`, `firstMonthOfTheYear` | removed: the picker counts with the fields. The first day of the week is the `firstDayOfWeek` input or option                                                                                                        |
| `format(date, displayFormat)`                                                                                                                                                                                                                                                      | `format(fields, displayFormat)`                                                                                                                                                                                      |
| `parse(value, parseFormat)`, `parseStrict(value, displayFormat, base?)`                                                                                                                                                                                                            | one `parse(text, displayFormat, base)`: the text in the format the input shows. It returns `NgxDateTimeFields`, `null` for another text; `base` is `NgxDateTimeFields`. The input does not call it for an empty text |
| `parseInput` of the formats, `OwlDateTimeFormats<TDisplay, TParse>`                                                                                                                                                                                                                | removed: `NgxDateTimeFormats<TDisplay>`                                                                                                                                                                              |
| `getYearName(date)`                                                                                                                                                                                                                                                                | `getYearName(year)`                                                                                                                                                                                                  |
| `this.setLocale(inject(OWL_DATE_TIME_LOCALE))` in the constructor                                                                                                                                                                                                                  | not needed: `DateTimeAdapter` takes the locale itself, so it is created by the injector                                                                                                                              |
| the protected `_localeChanges`, `millisecondsInDay`, `milliseondsInMinute`, `useUtcForDisplay` of the pre-made adapters                                                                                                                                                            | removed. `localeChanges` emits on `setLocale()`                                                                                                                                                                      |

`DateTimeAdapter` is the contract only: all its methods are abstract but the ones of the locale.
`IntlDateTimeAdapter` is new, the base of the adapters that write and read the texts and give the names with `Intl`:
an adapter that extends it writes `toFields()`, `fromFields()`, `now()` and `deserialize()`.
The pre-made adapters extend it. An adapter with the formats of its date library extends `DateTimeAdapter`
and writes `format()`, `parse()`, `getYearRange()` and the names as well.
`getDateNames()` of the pre-made adapters gives the day only, in the digits of the locale.
`getYearRange(displayFormat)` is new: the years that a format shows and reads back, see [Typed text](#typed-text).
`getTimerFormat()` and `getFormatHour12()` are new and optional: the seconds and the clock of the timer in a format
of the adapter, see [Another date library](README.md#another-date-library).
The methods of the texts take the calendar of the picker as their last, optional parameter: `format()`, `parse()`,
`getYearRange()`, `getYearName()` and `getMonthNames()`, which takes the year too. `supportsCalendar()` is new
and optional: an adapter of your own supports the Gregorian calendar only, as before. See [Calendars](README.md#calendars).

`NativeDateAdapter` and `UnixTimestampAdapter` have the same methods: an application that calls them,
as `adapter.addCalendarDays()`, counts with its date library instead.

The types say `| null` where a value can be `null`, as in `selected()` of the picker: an application
in the strict mode of TypeScript may need to check for it.

## Events

`beforePickerClose` is new: it is emitted when the leave animation of the popup or the dialog starts,
`afterPickerClosed` when it is done.

Where the animations of Angular are disabled, the picker opens and closes at once.
Before, it never emitted `afterPickerOpen` there and `isOpen()` stayed `false`, and it closed only after
the time of the leave animation.
A picker closed while its enter animation runs emits no `afterPickerOpen` any more.
A picker opened while its leave animation runs ends the closing at once (`afterPickerClosed`) and opens again.
Before, it stayed closed, also with `[opened]` set back to `true`.

The `valueChanges` of a form control emits once for each typed text, as `ngModelChange` does. Before, it emitted twice.

## Labels

The labels of `NgxDateTimeIntl` are one signal, `labels`, the `changes` stream is removed: the pickers show a change of the labels at once.

| Before                                                  | After                                                                                                       |
| :------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------- |
| `override cancelBtnLabel = 'Annuler';` in a subclass    | `override readonly labels = signal({ ...NGX_DATE_TIME_DEFAULT_LABELS, cancelBtnLabel: 'Annuler' });`        |
| `intl.cancelBtnLabel = 'Annuler'; intl.changes.next();` | `intl.labels.update(labels => ({ ...labels, cancelBtnLabel: 'Annuler' }))`, or `intl.labels.set(allLabels)` |
| `intl.cancelBtnLabel`                                   | `intl.labels().cancelBtnLabel`                                                                              |

`NgxDateTimeLabels` is the type of the labels, `NGX_DATE_TIME_DEFAULT_LABELS` are the English ones, the default ones.
The labels for screen readers of the timer inputs are new: `hourInputLabel`, `minuteInputLabel` and `secondInputLabel`.
They were in English only. `pickerLabel` is new too: the name of the popup and the dialog. So are the hints of the
days that cannot be selected: `minDateLabel`, `maxDateLabel`, `maxRangeStartLabel` and `maxRangeEndLabel`, with a
`{date}` placeholder for the bound. Labels of your own that spread `NGX_DATE_TIME_DEFAULT_LABELS` get the English
ones; a full `NgxDateTimeLabels` object needs these keys.
The label getters of the timer (`upHourButtonLabel` … `downSecondButtonLabel`) and of the container (`cancelLabel`,
`setLabel`, `fromLabel`, `toLabel`) are removed: read the labels from `NgxDateTimeIntl`.

The `prevMultiYearLabel` and `nextMultiYearLabel` labels have a `{count}` placeholder for the number of years
on a page of the multi-year view: `'Previous {count} years'`. A custom label without it is shown as is.
