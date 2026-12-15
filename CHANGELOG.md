# Changelog

All notable changes to this project will be documented in this file. See [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version) for commit guidelines.

## [22.4.2](https://github.com/dintecom/ngx-datetime-picker/compare/v22.4.1...v22.4.2) (2026-12-15)

### Bug Fixes

* a new end of a range takes the form of the other one ([1c83c03](https://github.com/dintecom/ngx-datetime-picker/commit/1c83c03d597a1bd9e9f8f7748966de70f231a70c))

## [22.4.1](https://github.com/dintecom/ngx-datetime-picker/compare/v22.4.0...v22.4.1) (2026-12-13)

### BEHAVIOR CHANGE

* a picker of dates compares the days of min and max, whatever their time.
* a picker of times compares the times of day of min and max, whatever their dates.
* maxRange of a picker of dates counts whole days: { days: 7 } is March 1 to March 7.

### Bug Fixes

* min and max as the picker shows them, maxRange in whole days ([9d558bc](https://github.com/dintecom/ngx-datetime-picker/commit/9d558bc60ee4b7fb66c33bb77711972ede268e9d))

## [22.4.0](https://github.com/dintecom/ngx-datetime-picker/compare/v22.3.3...v22.4.0) (2026-12-12)

### BEHAVIOR CHANGE

* `valueChanges` emits once per typed text.
* a 2-digit year is read as the year of the hundred of the format, not the one closest to the value.
* a disabled inline picker takes no clicks, keys or focus.
* a locale without a region has the week of its likely region: `en` starts on Sunday.
* a picker opened during its leave animation closes at once and opens again.
* the `min` and `max` attributes of the input are on the clock, without the milliseconds.
* the calendar and the timer write the digits of the locale and take them typed.
* the components bring their styles: round corners, the text in `on-surface`, the timer inputs without a background, the focus shown by `:focus-visible` only.
* the dialog is as large as the popup, `dialog-width` is `18.5em`. On a phone it takes the whole screen.
* the input of `yearOnly` shows the month (`9/2026`), the one of `multiYearOnly` the year. A picked month is its first day, a year January 1, at 00:00 without a timer.
* the input reads a typed text only in the format it shows the value in: `strictFormat` is removed. `Jan 16 2024` and `01.02.2026` in `en-US` get `ngxDateTimeParse`.
* the native adapter reads an ISO date without a time (`'2026-01-05'`) as the local midnight.
* the native adapters write the dates in the calendar of the picker, the Gregorian one by default, also for `fa` and `th`.
* the popup opens below or above the input, at its start or its end, and keeps its side on a scroll. One that fits nowhere is pushed into the viewport.
* the timer arrows step over the hour the clock skips when the summer time starts.
* the timer has the clock of the locale (`hour12Timer` is `null`), AM/PM have the names of the locale. A set `hour12Timer` sets the clock of the input too.
* the Unix timestamp adapter takes `0` as a date; a text that is not a date gets `ngxDateTimeParse`.
* the week numbers follow the region of the locale: the week of January 1 for `en-US`, ISO 8601 for `de`.
* the years of the input are the ones its format shows and reads back: 1000–9999 for `year: 'numeric'`, the hundred around the current year for `'2-digit'`. A value out of them gets `ngxDateTimeMin` or `ngxDateTimeMax`.
* without `showSecondsTimer`, the calendar and the timer set 0 seconds.

### ⚠ BREAKING CHANGES

* Ngx prefix, adapters on the date and time on the clock, ng update to 22.4

### Features

* a range on two form controls and the longest range ([8a2b738](https://github.com/dintecom/ngx-datetime-picker/commit/8a2b738f42e66607963e51ab432982fc440ff29c))
* calendars of Intl and of the application ([cd75154](https://github.com/dintecom/ngx-datetime-picker/commit/cd75154ce86a06e4ed4875e739c91d82a6ff3d3d))
* design tokens for theming, the components bring their styles ([142b3e2](https://github.com/dintecom/ngx-datetime-picker/commit/142b3e229518a938e12dad90fbf6271bc6af1f95))
* Ngx prefix, adapters on the date and time on the clock, ng update to 22.4 ([a49506a](https://github.com/dintecom/ngx-datetime-picker/commit/a49506a7d585e667b5d9ef3fcd478f6907724970))

### Bug Fixes

* a disabled trigger does not open the picker ([e3fb885](https://github.com/dintecom/ngx-datetime-picker/commit/e3fb885b631833f40957066abff2dea7d937095c))
* disabled pickers, the timestamp 0, ranges, the timer over DST and the digits of the locale ([d41a336](https://github.com/dintecom/ngx-datetime-picker/commit/d41a33656e73779e06ea8ef1082023ecf4df375a))
* labels centered in any font, the dialog as large as the popup, one range of two inputs ([482e060](https://github.com/dintecom/ngx-datetime-picker/commit/482e0600d6ecd95c62c6ef79b22ace013af0724f))
* the calendar enables a month and a year by the date they select ([1042349](https://github.com/dintecom/ngx-datetime-picker/commit/10423491921d4772bc969adeb0f8ed32adbc0767))
* the clock, the week numbers and AM/PM follow the locale ([c5eabb2](https://github.com/dintecom/ngx-datetime-picker/commit/c5eabb29d1948a4f122ad0faea848265abf99612))
* the timer box ignores letters and keeps the PM of a typed hour ([8ffb74e](https://github.com/dintecom/ngx-datetime-picker/commit/8ffb74e1f1b57373ac8a79a2c32cb2a09ce837ca))
* valueChanges emits once per typed text, an ISO date is the local midnight ([eb5a605](https://github.com/dintecom/ngx-datetime-picker/commit/eb5a6058ebd84127b5b615b5822bdfadaffb80c6))


## [22.3.3](https://github.com/dintecom/ngx-datetime-picker/compare/v22.3.2...v22.3.3) (2026-12-03)

### Features

* month and year input formats for yearOnly and multiyearOnly ([1e6101d](https://github.com/dintecom/ngx-datetime-picker/commit/1e6101d54ce6fc530d6dff83bb5ef3cf6d9e263c))

## [22.3.2](https://github.com/dintecom/ngx-datetime-picker/compare/v22.3.1...v22.3.2) (2026-12-03)

### Features

* one rule for the missing fields of a date ([114ecad](https://github.com/dintecom/ngx-datetime-picker/commit/114ecadb94c0939a38d4216ea27dec947b22b334))

## [22.3.1](https://github.com/dintecom/ngx-datetime-picker/compare/v22.3.0...v22.3.1) (2026-12-03)

### Bug Fixes

* start the missing smaller fields in strict parsing ([6a14486](https://github.com/dintecom/ngx-datetime-picker/commit/6a144860003150c208eed7c71e1685ace844db92))

## [22.3.0](https://github.com/dintecom/ngx-datetime-picker/compare/v22.2.0...v22.3.0) (2026-12-03)

### BEHAVIOR CHANGE

* `owl-hour-input` takes a typed hour as it is in the 24-hour mode.
* the popup takes `panelClass`, `backdropClass` and `scrollStrategy` at each opening, not only at the first one.
* with the animations of Angular disabled, the picker opens and closes at once. A picker closed during its enter animation emits no `afterPickerOpen`.
* without `firstDayOfWeek`, the week starts on the day of the locale from `Intl.Locale`, not from the locale data of Angular.

### ⚠ BREAKING CHANGES

* CDK dialog, signal inputs and provideOwlDateTime options
* name the files and classes after the Angular style guide

### Code Refactoring

* name the files and classes after the Angular style guide ([800c319](https://github.com/dintecom/ngx-datetime-picker/commit/800c319bd83562d7f2caea4987131e8fbccfbac5))

### Features

* CDK dialog, signal inputs and provideOwlDateTime options ([3b343a0](https://github.com/dintecom/ngx-datetime-picker/commit/3b343a0610dca6de3bd5ef224fbd8a559f524426))


## [22.2.0](https://github.com/dintecom/ngx-datetime-picker/compare/v22.1.0...v22.2.0) (2026-12-02)

### Features

* parse the typed text by the display format with strictFormat ([#9](https://github.com/dintecom/ngx-datetime-picker/issues/9)) ([ab9aaea](https://github.com/dintecom/ngx-datetime-picker/commit/ab9aaeacf513f097e1a76f5cec2d12b4f1028b8d))

## [22.1.0](https://github.com/dintecom/ngx-datetime-picker/compare/v22.0.1...v22.1.0) (2026-11-10)

### Features

* apply the typed hour and minute immediately ([7425065](https://github.com/dintecom/ngx-datetime-picker/commit/74250657a1ade5a2468332ef5b751323fcdb337b))
* lazyValidation global option ([00022d0](https://github.com/dintecom/ngx-datetime-picker/commit/00022d05969399505164b481619cd0370c2321a0))
* lazyValidation input ([b4193e4](https://github.com/dintecom/ngx-datetime-picker/commit/b4193e4d31a14a237e89c7a0b9b1d8de559b0572))
* pickerOpening and pickerClosing events, opening and closing state ([849ef30](https://github.com/dintecom/ngx-datetime-picker/commit/849ef304f4ed115593a46fa59e8f2ca7381e3a30))
* select the timer box text on focus ([9d25a42](https://github.com/dintecom/ngx-datetime-picker/commit/9d25a42b87d1660f67ce3916f3d07537d21a8dce))
* strictFormat input for the format validation ([2d8037d](https://github.com/dintecom/ngx-datetime-picker/commit/2d8037de7e3bf577552a0440b296856cb8698a35))
* timerInputDebounce input for the typed time ([f4440c6](https://github.com/dintecom/ngx-datetime-picker/commit/f4440c6e8379633502f4063de1b8947b9e305d9a))
* validate the typed text against the display format ([5994eea](https://github.com/dintecom/ngx-datetime-picker/commit/5994eea983ba4f19188cd9ac1c37e9692ece89e5))
* wrap the hour, minute and second boxes around ([dc00833](https://github.com/dintecom/ngx-datetime-picker/commit/dc008339f98696e705c5259a7acc77d4779ce8ac))
* wrapTimer input for the timer wrap-around ([8d20b2a](https://github.com/dintecom/ngx-datetime-picker/commit/8d20b2a0064277a92eb2e0a10d635843116f356d))

### Bug Fixes

* emit afterPickerOpen after the picker is marked opened ([182d8a6](https://github.com/dintecom/ngx-datetime-picker/commit/182d8a6facc4a4a1c39d6c3d8ecd7fed0847fe15))
* show the arrow key value in the focused timer box ([53f42ec](https://github.com/dintecom/ngx-datetime-picker/commit/53f42ec1553e7610297e4679510aaf08adae7731))
* step the timer box from the typed value ([693dafc](https://github.com/dintecom/ngx-datetime-picker/commit/693dafc001864e4fe8281823a9499df53b9d767f))

## [22.0.1](https://github.com/dintecom/ngx-datetime-picker/compare/v22.0.0...v22.0.1) (2026-07-08)

## [22.0.0](https://github.com/dintecom/ngx-datetime-picker/compare/v20.0.1...v22.0.0) (2026-07-08)

### Features

* add auto-select demo showing calendar-only auto-close behavior ([f41b0ad](https://github.com/dintecom/ngx-datetime-picker/commit/f41b0ad571603621defc8c7a07fcef1d45a78834))
* add full zoneless support by removing NgZone dependency ([8f16344](https://github.com/dintecom/ngx-datetime-picker/commit/8f16344b57e542258e3c015639d3d472971f9aec))
* add owl-hour-input component ([1221fbd](https://github.com/dintecom/ngx-datetime-picker/commit/1221fbd1720a370f4a63d95229c4d6b11a57cdb0))
* drop CDK inline styles ([9a5451e](https://github.com/dintecom/ngx-datetime-picker/commit/9a5451eb8e3ffa41f4a10c896916fc9786ee7465))
* rename package to @dintecom/ngx-datetime-picker ([a65b6e5](https://github.com/dintecom/ngx-datetime-picker/commit/a65b6e5aac5f5f2c5dba4d2c67d4b0b9b71627f9))
* update to Angular 21 ([8b357e7](https://github.com/dintecom/ngx-datetime-picker/commit/8b357e778721ebcd7641ac5ca355f547d4e144bb))
* update to Angular 22 ([0dd00fe](https://github.com/dintecom/ngx-datetime-picker/commit/0dd00fe276c8252f100987adb31fa4bb17e15858))

### Bug Fixes

* add inputmode="numeric" to time picker inputs for better mobile UX ([c3f87bf](https://github.com/dintecom/ngx-datetime-picker/commit/c3f87bf7b4b750e6e5c173e76142e8e9031174f6)), closes [#231](https://github.com/danielmoncada/date-time-picker/issues/231)
* cleanup after merge ([06cef70](https://github.com/dintecom/ngx-datetime-picker/commit/06cef70ce476d102258c1b1ed3fd1966ea935557))
* display seconds in input when showSecondsTimer is enabled ([#213](https://github.com/danielmoncada/date-time-picker/issues/213)) ([06899b8](https://github.com/dintecom/ngx-datetime-picker/commit/06899b84bb4cdbef5da8b8e6166af92cfdd2d3c1))
* make demo .custom-panel and .custom-backdrop globally ([4460eab](https://github.com/dintecom/ngx-datetime-picker/commit/4460eabe214146e219d0a1992e476b0c2e071f71))
* NG0953: Unexpected emit for destroyed `OutputRef`. The owning directive/component is destroyed. ([f4ba5df](https://github.com/dintecom/ngx-datetime-picker/commit/f4ba5df22d751bf3a64ff2018eb1363799fb0b41))
* pass calendar-month-view ([ec1ad37](https://github.com/dintecom/ngx-datetime-picker/commit/ec1ad37b7a12c7804c134e1027131577af8d1f16))
* rewrite OwlHourInputComponent to signals and standalone ([d30df86](https://github.com/dintecom/ngx-datetime-picker/commit/d30df8682e20787e7e2180d6f6042d1278c757f2))
* zone issues for ng21 testing ([5e4fa6d](https://github.com/dintecom/ngx-datetime-picker/commit/5e4fa6d5a82390b43cd8efe3d79429857318612d))
