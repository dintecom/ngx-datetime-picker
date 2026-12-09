# Migration Guide

This release removes the NgModules and the deprecated provider functions, moves the inputs to signal inputs
and sets the options of the pickers with one function, `provideOwlDateTime`, on any level.

## Providers

The library needs a date adapter only. `provideOwlDateTime` is for the options, it is not required.

**Before:**
```typescript
@NgModule({
  imports: [OwlDateTimeModule, OwlNativeDateTimeModule]
})
export class AppModule { }

// or
bootstrapApplication(AppComponent, {
  providers: [
    provideOwlDateTime(),
    provideOwlNativeDateTime(),
    provideOwlDateTimeOptions({ multiYear: { yearRows: 5 } })
  ]
});
```

**After:**
```typescript
bootstrapApplication(AppComponent, {
  providers: [
    provideOwlNativeDateTime(),
    provideOwlDateTime({ multiYear: { yearRows: 5 } })
  ]
});
```

The components and directives are standalone: import `OwlDateTime`, `OwlDateTimeInput`,
`OwlDateTimeTrigger`, `OwlDateTimeInline` and the others where they are used.

Their classes have no type suffix:

| Before                          | After                  |
| :------------------------------ | :--------------------- |
| `OwlDateTimeComponent`          | `OwlDateTime`          |
| `OwlDateTimeInlineComponent`    | `OwlDateTimeInline`    |
| `OwlDateTimeInputDirective`     | `OwlDateTimeInput`     |
| `OwlDateTimeTriggerDirective`   | `OwlDateTimeTrigger`   |
| `OwlCalendarComponent`          | `OwlCalendar`          |
| `OwlMonthViewComponent`         | `OwlMonthView`         |
| `OwlYearViewComponent`          | `OwlYearView`          |
| `OwlMultiYearViewComponent`     | `OwlMultiYearView`     |
| `OwlCalendarBodyComponent`      | `OwlCalendarBody`      |
| `OwlTimerComponent`             | `OwlTimer`             |
| `OwlTimerBoxComponent`          | `OwlTimerBox`          |
| `OwlHourInputComponent`         | `OwlHourInput`         |

The selectors stay. The `exportAs` names, the inputs and the outputs that changed are in
[Renamed and changed](#renamed-and-changed).

| Removed                                                                 | Use instead                                                    |
| :---------------------------------------------------------------------- | :------------------------------------------------------------- |
| `OwlDateTimeModule`                                                     | the standalone components and directives                       |
| `OwlNativeDateTimeModule`, `owlNativeDateTimeProviders()`               | `provideOwlNativeDateTime()`                                   |
| `provideOwlNativeDateTimeWithFormats(formats)`, `owlNativeDateTimeProvidersWithFormats(formats)` | `provideOwlNativeDateTime(formats)`   |
| `provideOwlUnixTimestampDateTimeWithFormats(formats)`                   | `provideOwlUnixTimestampDateTime(formats)`                     |
| `provideOwlDateTime()` without options, `owlDateTimeProviders()`, `provideOwlDialog()` | nothing                                         |
| `provideOwlDateTimeOptions(options)`                                    | `provideOwlDateTime(options)`                                  |
| `OptionsTokens.all`, `OptionsTokens.multiYear`                          | `OWL_DATE_TIME_OPTIONS`                                        |
| `Options`, `DefaultOptions`                                             | `OwlDateTimeOptions`, `OwlDateTimePartialOptions`              |
| `OWL_DATE_TIME_LOCALE_PROVIDER`                                         | nothing, `OWL_DATE_TIME_LOCALE` defaults to `LOCALE_ID`        |
| `OWL_DATETIME_VALUE_ACCESSOR`, `OWL_DATETIME_VALIDATORS`, `optionsProviders`, `defaultOptionsFactory`, `multiYearOptionsFactory` | nothing |

The adapter functions return `Provider[]`, so they work in the `providers` of a component too.
Their formats are partial: give only the formats to change, the others are the default ones of the adapter.
The formats are typed per adapter: `OwlNativeDateTimeFormats` and `OwlUnixTimestampDateTimeFormats`
take `Intl.DateTimeFormatOptions`; `OwlDateTimeFormats` is generic, `OwlDateTimeFormats<TDisplay, TParse>`.

## Options

`provideOwlDateTime(options)` works in the application config, in the `providers` of a route and of a component.
Each level gives only what it changes, the rest comes from the level above. An input set on the element wins.

More inputs have a global option now: `pickerMode`, `panelClass`, `backdropClass`, `rangeSeparator`,
`firstDayOfWeek`, `hideOtherMonths`, `showCalendarWeeks`, `hour12Timer`, `showSecondsTimer`, `stepHour`,
`stepMinute`, `stepSecond`. See [Global options](README.md#global-options).

The `scrollStrategy` option is a factory, `inject()` works in it:

```typescript
provideOwlDateTime({
  scrollStrategy: () => inject(Overlay).scrollStrategies.reposition()
})
```

## Dialog mode

`pickerMode="dialog"` opens a CDK dialog. It follows the `DEFAULT_DIALOG_CONFIG` of the project, its container
is `cdk-dialog-container` instead of `owl-dialog-container`. It plays the leave animation of the picker
before it closes.
See [Dialog mode](README.md#dialog-mode).

## Signal inputs

The bindings of the inputs in the templates stay. The code that reads or sets the inputs and the state changes:

| Before                                      | After                                                              |
| :------------------------------------------ | :----------------------------------------------------------------- |
| `picker.opened`                             | `picker.isOpen()`                                                  |
| `picker.opened = true`, `picker.open()`     | `picker.open()`, or the `[opened]` binding                         |
| `picker.disabled`                           | `picker.isDisabled()`                                              |
| `picker.startAt`                            | `picker.startDate()` (the input `startAt()`, or the value)         |
| `picker.selected`, `picker.selecteds`       | `picker.selected()`, `picker.selecteds()`                          |
| `picker.pickerType`, `picker.pickerMode` …  | `picker.pickerType()`, `picker.pickerMode()` …                     |
| `input.value`, `input.values`               | `input.currentValue()`, `input.currentValues()`                    |
| `input.min`, `input.max`                    | `input.minDate()`, `input.maxDate()` (with the `strictFormat` defaults) |
| `input.disabled = true`                     | the `[disabled]` binding, or a form control                        |
| `input.disabledChange`, `picker.disabledChange` | the `isDisabled()` signals                                     |
| `trigger.disabled`                          | `trigger.isDisabled()`                                             |
| `calendar.currentView = view`               | `calendar.setView(view)`; `calendar.currentView()` reads it        |
| `inline.value`, `inline.values`             | `inline.selected()`, `inline.selecteds()`                          |

An input is set through its binding in the template, or with `componentRef.setInput()`.

## Renamed and changed

| Before                                                                 | After                                                              |
| :--------------------------------------------------------------------- | :----------------------------------------------------------------- |
| `#view="owlYearView"` on `owl-date-time-month-view`, `"owlMonthView"` on `owl-date-time-year-view` (they were swapped) | `"owlMonthView"` on the month view, `"owlYearView"` on the year view |
| `(change)` of `owl-date-time-year-view` and `owl-date-time-multi-year-view` | `(selectedChange)`                                        |
| `(select)` of `[owl-date-time-calendar-body]`                          | `(selectedValueChange)`                                            |
| `enum DateView`                                                        | a constant object with the same values; `'month'`, `'year'` and `'multi-years'` work as `startView` too |
| `picker.confirmSelectedChange.emit(value)`, `input.valueChange.emit(value)` | they are `Subject`s: `.next(value)`                         |
| `(beforePickerOpen)` and `(afterPickerOpen)` gave `null`               | they give nothing                                                  |
| `(afterPickerClosed)` gave `[]` in the single mode without a value     | it gives `null`                                                    |
| `(dateTimeChange)`, `(dateTimeInput)` typed as `any`                   | `OwlDateTimeInputEvent<T>`                                         |
| `timer.upHourEnabled()` and the other `…Enabled()` methods, `hourInput.upBtnClicked()`, `downBtnClicked()` | removed from the public API |
| `owl-date-time-timer-box` without `[min]` and `[max]`                  | they are required inputs                                           |
| `(selectedChange)` of `owl-date-time-month-view` typed as `T \| null` | `T`: it always gives the selected date                           |
| `(userSelection)` of `owl-date-time-month-view` and `owl-date-time-calendar`, `(keyboardEnter)` of `owl-date-time-year-view` and `owl-date-time-multi-year-view` | removed: `(selectedChange)` follows a selection |

The popup is created on each opening, so it takes the `panelClass`, `backdropClass` and `scrollStrategy`
of the picker as they are at that moment. Before, it kept the ones of the first opening.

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

The input of a calendar picker (`pickerType="calendar"`) with `yearOnly` shows the month (`9/2026`), the one
with `multiyearOnly` the year (`2026`): the new formats `monthPickerInput` and `yearPickerInput`. Before, it showed the date.
The formats of a custom adapter may have none of them, the input shows `datePickerInput` then.

A month picked with `yearOnly` is its first day, a year picked with `multiyearOnly` is January 1, at 00:00 when
the picker has no timer: as a month typed with `strictFormat` (`9/2026`). Before, they took the day and the time
of the current value, or of today.

`owl-hour-input` takes a typed hour as it is in the 24-hour mode. Before, it added 12 to an hour
typed in the afternoon in this mode too.

`hour12Timer` is `null` by default: the timer takes the clock of the locale, the 12-hour one for `en-US`.
Before, it was `false`, the 24-hour timer for any locale. Set `hour12Timer: false` in `provideOwlDateTime`
to keep it. A set `hour12Timer` sets the clock of the input too: `22:30` with `false`, `10:30 PM` with `true`.
Before, the input took the clock of the locale. A format with its own `hour12` or `hourCycle` keeps its clock,
and the timer follows it when `hour12Timer` is not set.

A disabled `owl-date-time-inline` disables its buttons, the inputs of its timer and its days: it takes no clicks,
keys or focus. Before, its calendar and timer still moved, only the value stayed.

The native adapters write the dates in the Gregorian calendar, the one of the calendar of the picker: `۲۰۲۶/۲/۱۳`
in `fa`. Before, `fa` and `th` showed the Persian and the Buddhist calendars over a Gregorian one, and `strictFormat`
took no typed text there.

The days and the years of the calendar, the week numbers and the timer are written in the digits of the locale,
as the input: `١٣` in `ar-EG`. The timer takes them typed, as the Latin ones. Before, they were Latin.

The arrows of the timer step the time by the hours, the minutes or the seconds that pass, so they step over the hour
the clock skips or repeats when the summer time starts or ends. Before, the hour down from 03:15 stayed at 03:15
on the day the clock skips 02:00 to 03:00.

The Unix timestamp adapter takes `0` (January 1, 1970, 00:00 UTC) as a date: the input shows it, `min` and `max`
of `0` validate. Before, it was no value. A typed text that is not a date gets `owlDateTimeParse` with this adapter
too: before, it got no error.

With the native adapter, an ISO 8601 date without a time given in code (`'2026-01-05'`, as a value, `min` or `max`)
is the local midnight, as a time without an offset is the local time. Before, it was the midnight in UTC:
January 4 west of UTC.

A keyboard event made in code, as in a test, must have the `key` (`'ArrowLeft'`, `'Enter'`, `'Escape'`):
the picker does not read the deprecated `keyCode` any more.

## Removed from the adapters

`DateTimeAdapter.firstDayOfTheWeek` and `firstMonthOfTheYear` are removed. Use the `firstDayOfWeek` input or option
for the first day of the week. `compareYear()` is removed, compare the years of `getYear()`.

For the authors of adapters: the protected `_localeChanges`, `millisecondsInDay` and `milliseondsInMinute`
of `DateTimeAdapter` are removed, as is `useUtcForDisplay` of the pre-made adapters.
`localeChanges` emits on `setLocale()`. `getValidDateOrNull()` is new: the given value if it is a valid date, otherwise `null`.
`differenceInCalendarDays()` returns `number | null`, `null` when a date is invalid, as the pre-made adapters did.
`isEqual()` and `isSameDay()` take `T | null`, the picker passes `null` for no date. An adapter that declares `T`
still compiles, its methods only need to return `false` for `null`.
`createDateFromFields()` is new: the date of the fields that are known (`OwlDateTimeFields`), for a `parseStrict()`
of an adapter. A missing field smaller than them starts its period, a larger one comes from the base date.
`addSeconds()` is new: the date plus the seconds that pass, the arrows of the timer step by it. Its default sets
the seconds of the date, which does not step over a change of the clock: override it in an adapter whose dates
have the time. `getDateNames()` gives the days of the month view: the day only, in the digits of the locale.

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

The labels of `OwlDateTimeIntl` are one signal, `labels`, the `changes` stream is removed: the pickers show a change of the labels at once.

| Before                                                   | After                                                                  |
| :------------------------------------------------------- | :--------------------------------------------------------------------- |
| `override cancelBtnLabel = 'Annuler';` in a subclass     | `override readonly labels = signal({ ...OWL_DATE_TIME_DEFAULT_LABELS, cancelBtnLabel: 'Annuler' });` |
| `intl.cancelBtnLabel = 'Annuler'; intl.changes.next();`  | `intl.labels.update(labels => ({ ...labels, cancelBtnLabel: 'Annuler' }))`, or `intl.labels.set(allLabels)` |
| `intl.cancelBtnLabel`                                    | `intl.labels().cancelBtnLabel`                                         |

`OwlDateTimeLabels` is the type of the labels, `OWL_DATE_TIME_DEFAULT_LABELS` are the English ones, the default ones.
The labels of the timer inputs for screen readers are new: `hourInputLabel`, `minuteInputLabel` and `secondInputLabel`.
They were in English only.
The label getters of the timer (`upHourButtonLabel` and the others) and of the container (`cancelLabel`, `setLabel`,
`fromLabel`, `toLabel`) are removed: read the labels from `OwlDateTimeIntl`.

The `prevMultiYearLabel` and `nextMultiYearLabel` labels have a `{count}` placeholder for the number of years
on a page of the multi-year view: `'Previous {count} years'`. A custom label without it is shown as is.
