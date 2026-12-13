# Migration Guide

What to change in an application, by version. From an older version, go through the sections from yours on.
The changes that need nothing from the application are in [CHANGELOG.md](CHANGELOG.md).

## From 22.3 to 22.4

### Run `ng update`

```bash
ng update @dintecom/ngx-datetime-picker
```

It updates the code of 22.2 and 22.3: the TypeScript code, the templates and the stylesheets.

- It renames the `Owl` names to the `Ngx` ones: classes, tokens, functions, elements, directives, `exportAs`,
  CSS classes and variables, error keys. The `owl-` names of other libraries stay.
- It renames the names of the table below.
- It replaces `OwlDateTimeModule` with the standalone components and `OwlNativeDateTimeModule` with
  `provideNgxNativeDateAdapter()`, and the removed provider functions with their replacements, see
  [From 22.2 to 22.3](#from-222-to-223).
- It takes out `strictFormat` and `picker.min.css`: the components bring their styles.

Where it cannot change the code, it leaves a `TODO(@dintecom/ngx-datetime-picker)` comment and counts them.

| 22.3                                                                                                                                  | 22.4                                                                                                       |
| :------------------------------------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------- |
| `NativeDateTimeAdapter`, `UnixTimestampDateTimeAdapter`                                                                               | `NativeDateAdapter`, `UnixTimestampAdapter`                                                                |
| `provideOwlNativeDateTime()`, `provideOwlUnixTimestampDateTime()`                                                                     | `provideNgxNativeDateAdapter()`, `provideNgxUnixTimestampAdapter()`                                        |
| `OWL_NATIVE_DATE_TIME_FORMATS`, `OWL_UNIX_TIMESTAMP_DATE_TIME_FORMATS`, `OwlNativeDateTimeFormats`, `OwlUnixTimestampDateTimeFormats` | `NGX_INTL_FORMATS`, `NgxIntlFormats`                                                                       |
| `DateView`, `DateViewType`, `PickerType`, `PickerMode`, `SelectMode`, `CalendarCell`                                                  | `NgxCalendarView`, `NgxCalendarView`, `NgxPickerType`, `NgxPickerMode`, `NgxSelectMode`, `NgxCalendarCell` |
| `DateView.MULTI_YEARS`, `'multi-years'`                                                                                               | `NgxCalendarView.MULTI_YEAR`, `'multi-year'`                                                               |
| `pickerType` `'both'`, `'calendar'`, `'timer'`                                                                                        | `'dateTime'`, `'date'`, `'time'`                                                                           |
| `multiyearOnly`                                                                                                                       | `multiYearOnly`                                                                                            |
| the format `fullPickerInput`                                                                                                          | `dateTimePickerInput`                                                                                      |
| `--container-enter-animation-duration`, `--container-leave-animation-duration`                                                        | `--ngx-dt-enter-animation-duration`, `--ngx-dt-leave-animation-duration`                                   |

### Change by hand

- **The `TODO(@dintecom/ngx-datetime-picker)` comments.**
- **Imports.** A template with `ngx-date-time-calendar`, `ngx-date-time-timer`, `ngx-hour-input` or a view
  imports `NgxCalendar`, `NgxTimer`, `NgxHourInput` or the view: `OwlDateTimeModule` gave them before.
- **Removed outputs and members.** `(pickerClosing)` is `(beforePickerClose)`, `input.dtPicker` is
  `input.ngxDateTime()`. `(userSelection)` of the calendar and the month view and `(keyboardEnter)` of the year
  and multi-year views are `(selectedChange)`. The migration does not change the code that reads
  `picker.multiyearOnly()`, subscribes to `picker.pickerClosing` or compares `pickerType` in other places than
  a `pickerType` property, a `PickerType` variable or `pickerType()`.
- **The calendar, its views and the timer used on their own.** Their inputs and outputs are `NgxDateTimeFields`,
  the date and time on the clock, instead of dates of the adapter. They have no type parameter.
  `picker.dateTimeChecker()`, `selectYear()`, `selectMonth()` and `selectDate()` take `NgxDateTimeFields` too.
  The members of their templates, as `timer.setHourValue()` and `calendar.toggleViews()`, are not public.
- **A date adapter of your own** is written anew, see [Another date library](README.md#another-date-library).
  The picker counts the days, the months and the time itself; the adapter turns its dates into
  `NgxDateTimeFields` and back. An adapter that writes the texts with `Intl` extends `IntlDateTimeAdapter`
  and writes `toFields()`, `fromFields()`, `now()` and `deserialize()`.

    | 22.3                                                                                              | 22.4                                                                                                    |
    | :------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------ |
    | `getYear()`, `getMonth()`, `getDate()`, `getHours()`, `getMinutes()`, `getSeconds()`, `clone()`   | `toFields(date)`                                                                                        |
    | `createDate()`, `setHours()`, `setMinutes()`, `setSeconds()`                                      | `fromFields(fields, previous?)`                                                                         |
    | `isValid()`, `isDateInstance()`, `getValidDateOrNull()`, `invalid()`                              | `deserialize(value)`: a valid date, `null` for anything else                                            |
    | `format(date, displayFormat)`                                                                     | `format(fields, displayFormat, calendar?)`                                                              |
    | `parse(value, parseFormat)`, `parseStrict(value, displayFormat, base?)`                           | `parse(text, displayFormat, base, calendar?)`: `NgxDateTimeFields`, `null` for a text of another format |
    | `getYearName(date)`                                                                               | `getYearName(year, calendar?)`                                                                          |
    | `parseInput` of the formats, `NgxDateTimeFormats<TDisplay, TParse>`                               | removed: `NgxDateTimeFormats<TDisplay>`                                                                 |
    | `this.setLocale(inject(OWL_DATE_TIME_LOCALE))` in the constructor                                 | removed: the adapter takes the locale itself                                                            |
    | the date arithmetic: `addCalendarDays()`, `compare()`, `isSameDay()`, `clampDate()`, `getDay()` … | removed: an application that called them on the pre-made adapters counts with its date library          |

    `getYearRange(displayFormat)` is new and required: the years that a format shows and reads back.

- **Labels.** A full `NgxDateTimeLabels` object needs the new keys `pickerLabel`, `minDateLabel`, `maxDateLabel`,
  `maxRangeStartLabel` and `maxRangeEndLabel`. Labels that spread `NGX_DATE_TIME_DEFAULT_LABELS` get the English ones.
- **Styles.** The styles of the picker come after the global styles of the application: a rule for a class of the
  picker needs one class more than the rule of the picker. Better, set the tokens of [Theming](README.md#theming).
  The frame of a timer input is `.ngx-dt-timer-field` around `.ngx-dt-timer-input`. `ngx-dt-trigger-disabled`
  has no styles of the picker.
- **The Unix timestamp adapter** takes `0` as January 1, 1970: use `null` for no value.

### Keep the behavior of 22.3

| 22.4                                                                               | To keep 22.3                                            |
| :--------------------------------------------------------------------------------- | :------------------------------------------------------ |
| The timer has the clock of the locale, the 12-hour one for `en-US`                 | `provideNgxDateTime({ hour12Timer: false })`            |
| AM/PM have the names of the locale                                                 | the labels `hour12AMLabel: 'AM'`, `hour12PMLabel: 'PM'` |
| A locale without a region has the week of its likely region: `en` starts on Sunday | `provideNgxDateTime({ firstDayOfWeek: 1 })`             |

## From 22.2 to 22.3

The names here are the ones of 22.3. 22.3 has no `ng update` migration: the first one is the one of 22.4,
and it changes the code of 22.2 too. An update to 22.3 only makes the changes of this table by hand.

### Done by `ng update` to 22.4

| 22.2                                                                                             | 22.3                                                                                                   |
| :----------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------- |
| `OwlDateTimeModule`                                                                              | the standalone `OwlDateTime`, `OwlDateTimeInput`, `OwlDateTimeTrigger`, `OwlDateTimeInline` where used |
| `OwlNativeDateTimeModule`, `owlNativeDateTimeProviders()`                                        | `provideOwlNativeDateTime()`                                                                           |
| `OwlUnixTimestampDateTimeModule`                                                                 | `provideOwlUnixTimestampDateTime()`                                                                    |
| `provideOwlNativeDateTimeWithFormats(formats)`, `owlNativeDateTimeProvidersWithFormats(formats)` | `provideOwlNativeDateTime(formats)`                                                                    |
| `provideOwlUnixTimestampDateTimeWithFormats(formats)`                                            | `provideOwlUnixTimestampDateTime(formats)`                                                             |
| `provideOwlDateTime()` without options, `owlDateTimeProviders()`, `provideOwlDialog()`           | nothing                                                                                                |
| `provideOwlDateTimeOptions(options)`                                                             | `provideOwlDateTime(options)`                                                                          |
| `OptionsTokens.all`, `OptionsTokens.multiYear`                                                   | `OWL_DATE_TIME_OPTIONS`, the multi-year view in its `multiYear`                                        |
| `Options`, `DefaultOptions`                                                                      | `OwlDateTimeOptions`, `OwlDateTimePartialOptions`                                                      |
| `OWL_DATE_TIME_LOCALE_PROVIDER`                                                                  | nothing, `OWL_DATE_TIME_LOCALE` is `LOCALE_ID` by default                                              |
| `OwlDateTimeComponent`, `OwlDateTimeInputDirective`, `OwlCalendarComponent` …                    | `OwlDateTime`, `OwlDateTimeInput`, `OwlCalendar` …: no type suffix                                     |
| `(change)` of the year and multi-year views, `(select)` of the calendar body                     | `(selectedChange)`, `(selectedValueChange)`                                                            |
| `#v="owlYearView"` on the month view, `"owlMonthView"` on the year view                          | `"owlMonthView"` on the month view, `"owlYearView"` on the year view                                   |

### Change by hand

- **The code that reads or sets the inputs.** They are signals; a template binds them as before, code sets them
  with `componentRef.setInput()`.

    | 22.2                                            | 22.3                                                        |
    | :---------------------------------------------- | :---------------------------------------------------------- |
    | `picker.opened`                                 | `picker.isOpen()`                                           |
    | `picker.opened = true`                          | `picker.open()`, or the `[opened]` binding                  |
    | `picker.disabled`                               | `picker.isDisabled()`                                       |
    | `picker.startAt`                                | `picker.startDate()`                                        |
    | `picker.selected`, `picker.selecteds`           | `picker.selected()`, `picker.selecteds()`                   |
    | `picker.pickerType`, `picker.pickerMode` …      | `picker.pickerType()`, `picker.pickerMode()` …              |
    | `input.value`, `input.values`                   | `input.currentValue()`, `input.currentValues()`             |
    | `input.min`, `input.max`                        | `input.minDate()`, `input.maxDate()`                        |
    | `input.disabled = true`                         | the `[disabled]` binding, or a form control                 |
    | `input.disabledChange`, `picker.disabledChange` | the `isDisabled()` signals                                  |
    | `trigger.disabled`                              | `trigger.isDisabled()`                                      |
    | `calendar.currentView = view`                   | `calendar.setView(view)`; `calendar.currentView()` reads it |
    | `inline.value`, `inline.values`                 | `inline.selected()`, `inline.selecteds()`                   |

- **The scroll strategies.** `OWL_DTPICKER_SCROLL_STRATEGY` and `OWL_DIALOG_SCROLL_STRATEGY` are removed:
  the `scrollStrategy` option is a factory, `inject()` works in it.

    ```typescript
    provideOwlDateTime({ scrollStrategy: () => inject(Overlay).scrollStrategies.reposition() });
    ```

- **The dialog** is a CDK dialog: its container is `cdk-dialog-container`, not `owl-dialog-container`, and it takes
  the `DEFAULT_DIALOG_CONFIG` of the CDK.
- **Events and members.**
    - `picker.confirmSelectedChange` and `input.valueChange` are `Subject`s: `.next(value)`, not `.emit(value)`.
    - `(beforePickerOpen)` and `(afterPickerOpen)` give nothing, `(afterPickerClosed)` gives `null` instead of `[]`
      in the single mode without a value.
    - The `[min]` and `[max]` of `owl-date-time-timer-box` are required.
    - `NumberFixedLenPipe` and the members of the templates of the timer and the hour input are removed.
- **Labels.** The labels of `OwlDateTimeIntl` are one signal, `labels`; the `changes` stream and the label getters
  of the timer and the container are removed.

    | 22.2                                                    | 22.3                                                                                                        |
    | :------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------- |
    | `override cancelBtnLabel = 'Annuler';` in a subclass    | `override readonly labels = signal({ ...OWL_DATE_TIME_DEFAULT_LABELS, cancelBtnLabel: 'Annuler' });`        |
    | `intl.cancelBtnLabel = 'Annuler'; intl.changes.next();` | `intl.labels.update(labels => ({ ...labels, cancelBtnLabel: 'Annuler' }))`, or `intl.labels.set(allLabels)` |
    | `intl.cancelBtnLabel`                                   | `intl.labels().cancelBtnLabel`                                                                              |

    A full `OwlDateTimeLabels` object needs the new keys `hourInputLabel`, `minuteInputLabel` and `secondInputLabel`.

- **A date adapter of your own.** `firstDayOfTheWeek` and `firstMonthOfTheYear` are removed: the first day
  of the week is the `firstDayOfWeek` input or option. So are the protected `_localeChanges`, `millisecondsInDay`
  and `milliseondsInMinute`.
- **Null in the types.** The types say `| null` where a value can be `null`, as `selected()` of the picker:
  an application in the strict mode of TypeScript checks for it.
- **Keyboard events made in code**, as in tests, have the `key` (`'ArrowLeft'`, `'Enter'`): the picker does not read
  `keyCode`.
