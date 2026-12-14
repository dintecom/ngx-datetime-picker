# @dintecom/ngx-datetime-picker

A date and time picker for Angular: popup, dialog and inline modes, ranges, locales, calendars and date adapters.

[![npm](https://img.shields.io/npm/v/@dintecom/ngx-datetime-picker.svg)](https://www.npmjs.com/package/@dintecom/ngx-datetime-picker)
[![npm](https://img.shields.io/npm/dm/@dintecom/ngx-datetime-picker.svg)](https://www.npmjs.com/package/@dintecom/ngx-datetime-picker)

**[Live demo](https://dintecom.github.io/ngx-datetime-picker/)**

## Versions

| Version          | Angular                                                                         |
| :--------------- | :------------------------------------------------------------------------------ |
| 22.3.0 and later | 22                                                                              |
| 22.0.0–22.2.x    | 22 and 21                                                                       |
| 21.x.x           | 21 and 20                                                                       |
| 20.x.x           | 20 and 19                                                                       |
| 19.x.x, 18.x.x   | the same major                                                                  |
| 17.x.x           | 17                                                                              |
| 16.x.x           | 13–16                                                                           |
| 13.x.x           | View Engine                                                                     |
| for Angular 8    | [DanielYKPan/date-time-picker](https://github.com/DanielYKPan/date-time-picker) |

22.3.0 and 22.4.0 change the API: no modules, signal inputs, the options of `provideNgxDateTime`, the `Ngx` prefix
instead of `Owl`. `ng update` migrates the code, see [Update](#update).

## Installation

The package needs Angular 22 with its forms, and the [Angular CDK](https://material.angular.dev/cdk/categories)
of the same version. It works with and without zone.js:

```bash
npm install @dintecom/ngx-datetime-picker @angular/cdk
```

### Update

```bash
ng update @dintecom/ngx-datetime-picker
```

The update to 22.4 renames the `Owl` names to the `Ngx` ones in the code, the templates and the styles,
and replaces the removed modules and provider functions. What is left to change by hand is in
[MIGRATION_GUIDE.md](MIGRATION_GUIDE.md#from-223-to-224).

### Styles

The components bring their styles: there is no stylesheet to add. The overlay styles of the CDK
(`overlay-prebuilt.css`) are not needed either, the CDK adds them itself. The colors, the corners and the font
are CSS variables, see [Theming](#theming).

In the calendar a day that cannot be selected is hatched, and the pointer or the focus on it shows why: before
`min`, after `max` or out of the longest range.
A day of another month is smaller, as it can be selected. In the range modes the pointer shows the range that
a click would select.

## How to Use

### Application configuration

A date adapter is the only provider the library needs. Without it the picker throws
`No provider found for DateTimeAdapter`.

```typescript
import { bootstrapApplication } from '@angular/platform-browser';
import { provideNgxNativeDateAdapter } from '@dintecom/ngx-datetime-picker';
import { App } from './app/app';

bootstrapApplication(App, {
    providers: [
        provideNgxNativeDateAdapter(),
        //...
    ],
});
```

The options of the pickers are set with `provideNgxDateTime({...})`, see [Global options](#global-options).

Import the components and directives where they are used:

```typescript
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgxDateTime, NgxDateTimeTrigger, NgxDateTimeInput } from '@dintecom/ngx-datetime-picker';

@Component({
    selector: 'app-example',
    imports: [ReactiveFormsModule, NgxDateTime, NgxDateTimeTrigger, NgxDateTimeInput],
    template: `
        <input
            [formControl]="selectedDate"
            [ngxDateTime]="dt1"
            [ngxDateTimeTrigger]="dt1"
            placeholder="Date Time"
        />
        <ngx-date-time #dt1 />
    `,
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
<input [ngxDateTime]="dt2" placeholder="Date Time" />
<button type="button" [ngxDateTimeTrigger]="dt2" aria-label="Open the picker">📅</button>
<ngx-date-time #dt2 />
```

The state is read as signals, `open()` and `close()` open and close the picker from the code:

```typescript
readonly picker = viewChild.required<NgxDateTime<Date>>('dt1');
readonly input = viewChild.required(NgxDateTimeInput);

isOpen = computed(() => this.picker().isOpen());
value = computed(() => this.input().currentValue());

openPicker(): void {
  this.picker().open();
}
```

### A range on two form controls

A `rangeFrom` and a `rangeTo` input inside `ngxDateTimeRange` have a form control each, with one date:
the picker of each input shows the whole range and selects the end of its input.

```html
<div ngxDateTimeRange [formGroup]="form">
    <input
        formControlName="start"
        [ngxDateTime]="from"
        [ngxDateTimeTrigger]="from"
        selectMode="rangeFrom"
        required
    />
    <ngx-date-time #from pickerType="date" />
    <input
        formControlName="end"
        [ngxDateTime]="to"
        [ngxDateTimeTrigger]="to"
        selectMode="rangeTo"
        required
    />
    <ngx-date-time #to pickerType="date" />
</div>
```

As in Material, the picker drops the other end that the selected one puts out of the range: a 'from' selected
after the 'to' empties the control of the 'to'. A typed date changes its own control only: while the 'from' is after
the 'to', both controls have the `ngxDateTimeRange` error. Each control has the errors of its own date:
`required`, `ngxDateTimeMin`, `ngxDateTimeMax`, `ngxDateTimeFilter`, `ngxDateTimeParse`.

### The longest range

`maxRange` is the longest range of the range modes: the 'to' is not later than the 'from' and it.
It is a length of time on the calendar and the clock, `NgxDateTimeDuration`: `years`, `months`, `days`, `hours`,
`minutes` and `seconds`, added in this order. Three and a half days are `{ days: 3, hours: 12 }`.

```html
<input [ngxDateTime]="picker" selectMode="range" [maxRange]="{ days: 7 }" [formControl]="week" />
<ngx-date-time #picker pickerType="date" />

<!-- Two controls: maxRange of ngxDateTimeRange is the one of both inputs -->
<div ngxDateTimeRange [maxRange]="{ months: 12 }" [formGroup]="form">…</div>
```

- The picker does not select a date past it, as one past `min` and `max`: the picker of the 'to' by the 'from',
  the picker of the 'from' by the 'to'. The picker of the `range` mode bounds the 'to' once the 'from' is selected,
  and the time of the end that its timer changes.
- A typed range that is longer has the `ngxDateTimeMaxRange` error, on both controls of `ngxDateTimeRange`.
- A picker of dates (`pickerType="date"`) counts whole days, the days of both ends among them, whatever the time
  of the values: `{ days: 7 }` is March 1 to March 7, `{ months: 12 }` January 1 to December 31. The time of
  `maxRange` does not count.
- A picker with a timer measures the time on the clock: `{ days: 3, hours: 12 }` from March 1, 10:00 is March 4, 22:00.
- The months and the years are the ones of the calendar of the picker. A month from January 31 ends in February:
  on the 27th for dates, on the 28th at the time of the 'from' with a timer.

### Keyboard

| Keys                                            | Action                                                                                                                     |
| :---------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------- |
| Alt + Down in the input                         | opens the picker                                                                                                           |
| Escape, Alt + Up                                | close the popup; the dialog closes on Escape by its config                                                                 |
| the arrows                                      | move by a day and a week in the month view, a month and 3 months in the year view, a year and a row in the multi-year view |
| Home, End                                       | the first and the last day of the month, month of the year, year of the page                                               |
| Page Up, Page Down                              | move by a month, a year or a page of years; with Alt by a year, 10 years or 10 pages                                       |
| Enter, Space                                    | select the active date, month or year                                                                                      |
| the arrows, Space on 'From' and 'To' of a range | move between the two ends, activate one                                                                                    |
| Up, Down and the wheel in the timer             | step the hours, the minutes and the seconds                                                                                |

### Animation

The popup and the dialog animate their opening and closing, no animation providers are needed.
The durations are [tokens](#theming): `--ngx-dt-enter-animation-duration` (400 ms by default)
and `--ngx-dt-leave-animation-duration` (100 ms), `0` turns an animation off.
They are off for a user who asks for reduced motion (`prefers-reduced-motion`).

Where the animations of Angular are disabled, as in a `TestBed` by default, the picker opens and closes at once,
so `await fixture.whenStable()` waits for it.

## Choose a date implementation

Provide one date adapter, or [write your own](#another-date-library):

- `provideNgxNativeDateAdapter(formats?)` - the native JavaScript `Date`
- `provideNgxUnixTimestampAdapter(formats?)` - milliseconds since Epoch (`number`)
- `provideNgxIsoStringAdapter(formats?, options?)` - the ISO 8601 strings of a backend (`string`),
  see [ISO 8601 strings](#iso-8601-strings)

They work on any level: in the application config, in the `providers` of a route and of a component.
A form may mix them: see [Adapters in a form](#adapters-in-a-form).

The formats are optional and partial: the ones given replace the default ones, the others stay.
These adapters write the texts with `Intl` and share the formats: a format is `Intl.DateTimeFormatOptions`,
the type is `NgxIntlFormats` and the defaults are `NGX_INTL_FORMATS`.

```typescript
provideNgxNativeDateAdapter({
    datePickerInput: { year: 'numeric', month: 'short', day: 'numeric' },
});
```

The `ngxFormats` directive (`NgxFormats`) changes the formats of the pickers inside its element, their popups
and dialogs too, and keeps the adapter. Its formats are partial as well, and they may change.

```html
<div [ngxFormats]="{ datePickerInput: { year: 'numeric', month: 'long', day: 'numeric' } }">
    <input [ngxDateTime]="picker" formControlName="birthday" />
    <ngx-date-time #picker pickerType="date" />
</div>
```

The input shows the value in the format of the `pickerType`: `dateTimePickerInput` for `dateTime`, `timePickerInput`
for `time`, and for `date` `datePickerInput`, `monthPickerInput` (`9/2026`) with `yearOnly`
or `yearPickerInput` (`2026`) with `multiYearOnly`. The typed text is read by the same format,
e.g. `13.02.2026, 13:05` for `ru-RU`: any other text gets the `ngxDateTimeParse` error, and the model gets `null`.

The format also sets the years that the input takes, the ones it shows and reads back:

| Year of the format | Years                                                               |
| :----------------- | :------------------------------------------------------------------ |
| `year: 'numeric'`  | 1000–9999: the year is typed with four digits                       |
| `year: '2-digit'`  | the hundred years around the current one: 49 before it and 50 after |
| none, as in a time | any                                                                 |

The picker gives no date out of them, and a value out of them gets the `ngxDateTimeMin` or `ngxDateTimeMax` error.
`min` and `max` only narrow them.

A value, `min`, `max`, `startAt` and `endAt` of the native adapter are a `Date` or an ISO 8601 string:
`'2026-01-05'` and `'2026-01-05T10:30:00'` are in the local time, `'2026-01-05T10:30:00Z'` is in UTC.
The ones of the Unix timestamp adapter are numbers. The native and the Unix timestamp adapters show the dates
in the time zone of the browser.

### ISO 8601 strings

`provideNgxIsoStringAdapter()` takes the values as the strings that a backend sends and gives strings back,
without a `Date` in the form. A value, `min`, `max`, `startAt` and `endAt` are strings of these forms:

| String                              | Is                       | The picker shows                 |
| :---------------------------------- | :----------------------- | :------------------------------- |
| `2026-12-09T09:36:33.9817231-05:00` | a moment, with an offset | it on the clock of the time zone |
| `2026-12-09T14:36:33Z`              | a moment, in UTC         | it on the clock of the time zone |
| `2026-12-09T09:36:33`               | a date and time          | it as it is                      |
| `2026-12-09`                        | a date                   | its midnight                     |
| `09:36:33.9823079`                  | a time                   | it today                         |

The .NET `DateTimeOffset` and `DateTime`, `DateOnly` and `TimeOnly` are written in these forms.
Any other string gets `null`, as `2026-02-31` does.

A changed value has the form of the string it replaces: a date stays a date, a moment in UTC stays in UTC.
The calendar and the timer keep the form of the value they change too: a value with a time keeps its time
with `kind: 'date'`. A picker without a value makes a new one of the `kind`: a timer with `kind: 'date'` or
a calendar with `kind: 'time'` changes nothing in it, and the console warns about it in the development mode.
A moment gets the offset of its date on the clock: `-05:00` in December and `-04:00` in July in New York.
The picker counts to the seconds: a changed value has no fractions of a second. A value that the picker
does not change is given back as it is.

The options are optional:

| Option     | Default           | Description                                                                                                                                                                                                             |
| :--------- | :---------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kind`     | `'dateTime'`      | The form of a new value, one that replaces no string: `'dateTime'`, a moment with the offset of the clock, `'date'` or `'time'`. They are the values of `pickerType`: a picker of the same one shows what the value has |
| `timeZone` | the browser's one | The time zone of the clock, its IANA name: `'America/New_York'`. A moment is shown and written on this clock, and today and now come from it. `null` and `''` are the browser's one, also over a time zone given above  |

```typescript
provideNgxIsoStringAdapter(undefined, { timeZone: 'America/New_York' });
```

The picker does not take the time zone from the value: an offset is not a time zone, `-05:00` is New York
in the winter and Chicago in the summer. For a place with a clock of its own, as a restaurant, give its time zone:
the picker shows the time of the restaurant to a user anywhere.

### Adapters in a form

A directive gives an adapter to the pickers inside its element, their popups and dialogs too. The adapter
of the application stays for the others: a form may have pickers of a `Date` and of a string, and the clocks
of different time zones.

| Directive                 | Class to import           | Adapter                                           |
| :------------------------ | :------------------------ | :------------------------------------------------ |
| `[ngxIsoStringAdapter]`   | `NgxIsoStringAdapter`     | the ISO 8601 strings, the input takes the options |
| `ngxNativeDateAdapter`    | `NgxNativeDateAdapter`    | the native `Date`                                 |
| `ngxUnixTimestampAdapter` | `NgxUnixTimestampAdapter` | the Unix timestamps                               |

```html
<!-- The adapter of the application -->
<input [ngxDateTime]="createdPicker" formControlName="createdAt" />
<ngx-date-time #createdPicker />

<!-- A date of a backend: 2026-12-09 -->
<ng-container [ngxIsoStringAdapter]="{ kind: 'date' }">
    <input [ngxDateTime]="birthdayPicker" formControlName="birthday" />
    <ngx-date-time #birthdayPicker pickerType="date" />
</ng-container>

<!-- A moment on the clock of the restaurant -->
<div class="field" [ngxIsoStringAdapter]="{ timeZone: restaurant().timeZone }">
    <input [ngxDateTime]="opensPicker" formControlName="opensAt" />
    <ngx-date-time #opensPicker />
</div>

<ngx-date-time-inline ngxIsoStringAdapter formControlName="day" />
```

An input and its picker are both inside the element, an error tells when they are not. The options of the input
may change: the picker shows a moment on the clock of the new time zone. The options that the input does not give
come from `NGX_ISO_STRING_ADAPTER_OPTIONS`, the second argument of `provideNgxIsoStringAdapter()`.

The pickers keep the formats of the place when its adapter writes the texts with `Intl`, as the native one does,
so that they look like the others. They have `NGX_INTL_FORMATS` otherwise.
`ngxFormats` changes them, on the element of the adapter directive too:

```html
<div
    [ngxIsoStringAdapter]="{ kind: 'date' }"
    [ngxFormats]="{ datePickerInput: { month: 'long', day: 'numeric' } }"
></div>
```

### Another date library

For Luxon, Day.js, Temporal or another date library, write an adapter, where `T` is the date type of the library.
The picker works with the date and time on the clock, `NgxDateTimeFields`: `year`, `month` (0 is January), `date`,
`hours`, `minutes` and `seconds`, and counts with them itself. All that a date of the library is and does
is in the adapter.

An adapter that extends `IntlDateTimeAdapter<T>` has four methods to write. The texts and the names are written
and read with `Intl` in the locale, a format is `Intl.DateTimeFormatOptions`:

| Method                          | Returns                                                                                        |
| :------------------------------ | :--------------------------------------------------------------------------------------------- |
| `toFields(date)`                | the date and time of the date on the clock                                                     |
| `fromFields(fields, previous?)` | the date of the date and time on the clock                                                     |
| `now()`                         | the current moment                                                                             |
| `deserialize(value)`            | the date of a value given to the picker: a valid date of the library, `null` for anything else |

```typescript
@Injectable()
export class LuxonAdapter extends IntlDateTimeAdapter<DateTime> {
    toFields(date: DateTime): NgxDateTimeFields {
        return {
            year: date.year,
            month: date.month - 1,
            date: date.day,
            hours: date.hour,
            minutes: date.minute,
            seconds: date.second,
        };
    }

    fromFields(fields: NgxDateTimeFields): DateTime {
        return DateTime.fromObject({
            year: fields.year,
            month: fields.month + 1,
            day: fields.date,
            hour: fields.hours,
            minute: fields.minutes,
            second: fields.seconds,
        });
    }

    now(): DateTime {
        return DateTime.now();
    }

    deserialize(value: unknown): DateTime | null {
        return DateTime.isDateTime(value) && value.isValid ? value : null;
    }
}
```

Provide it with `provideNgxAdapter()`, the formats of `Intl` fit it:

```typescript
bootstrapApplication(App, {
    providers: [provideNgxAdapter(LuxonAdapter)],
});
```

For the pickers of an element, write a directive with `provideNgxAdapter()`, the one that the adapter directives
of the library are made with. It works as they do: the pickers keep the formats of the place when its adapter
takes the same formats, and `ngxFormats` changes them on the same element too.

```typescript
@Directive({
    selector: '[appLuxonAdapter]',
    providers: provideNgxAdapter(LuxonAdapter),
})
export class AppLuxonAdapter {}
```

```html
<div appLuxonAdapter>
    <input [ngxDateTime]="picker" formControlName="createdAt" />
    <ngx-date-time #picker />
</div>
```

`provideNgxAdapter(adapter, formats?)` works on any level: in the `providers` of a directive, a component, a route
and the application. An adapter that extends `IntlDateTimeAdapter` has `NGX_INTL_FORMATS` by default.

An adapter is created by the injector: it takes the locale from `NGX_DATE_TIME_LOCALE` itself.
`deserialize()` may take what the backend sends as well, as a value, `min`, `max`, `startAt` and `endAt`:
an ISO 8601 string.

For the formats and the names of the date library itself, extend `DateTimeAdapter<T>`: it has no `Intl`,
all its methods but `getLocale()` and `setLocale()` are to write. Besides the four above, where `calendar`
is the [calendar](#calendars) of the picker, the Gregorian one when not given:

| Method                                                                                                                 | Returns                                                                                                                                                                                                                                         |
| :--------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `format(fields, displayFormat, calendar?)`                                                                             | the text of the date and time in the format                                                                                                                                                                                                     |
| `parse(text, displayFormat, base, calendar?)`                                                                          | the date and time of a typed text, `null` for a text that is not in the format. A field that the format lacks comes from `base` when it is larger than the typed ones, and starts its period when it is smaller: `9/2026` is September 1, 00:00 |
| `getYearRange(displayFormat, calendar?)`                                                                               | the first and the last year of the calendar that the format shows and reads back, `null` for any year. `min` and `max` only narrow them                                                                                                         |
| `getYearName(year, calendar?)`, `getMonthNames(style, year?, calendar?)`, `getDayOfWeekNames(style)`, `getDateNames()` | the names in the calendar: the year, the months of the year from its first one (13 in a leap year of the Hebrew calendar), the 7 days from Sunday, the 31 days of a month                                                                       |

Two methods are optional, they have defaults:

| Method                                 | Returns                                                                                                                                                                                                                                    |
| :------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getTimerFormat(displayFormat, timer)` | the format of the input of a picker with a timer: with the seconds when `timer.seconds`, with the clock of `timer.hour12` (the `hour12Timer` input, `null` when not set) unless the format has its own one. The format as it is by default |
| `getFormatHour12(displayFormat)`       | the clock of the format: `true` for the 12-hour one, `false` for the 24-hour one, `null` for none. The timer follows it when `hour12Timer` is not set. `null` by default                                                                   |
| `supportsCalendar(calendar)`           | whether the adapter writes the texts in the calendar. The Gregorian one only by default, the calendars of `Intl` for an adapter that extends `IntlDateTimeAdapter`                                                                         |

The formats are typed with `NgxDateTimeFormats<TDisplay>`, e.g. `NgxDateTimeFormats<string>` for `'DD.MM.YYYY'`.
`provideNgxAdapter()` takes them as its second argument, required for such an adapter. The pickers of a directive
of such an adapter keep the formats of the place when its adapter is of the same class.

The Luxon adapter with the formats and the names of Luxon:

```typescript
import { DateTime, Info, Settings } from 'luxon';

// The formats of Luxon: the tokens of toFormat()
export const LUXON_FORMATS: NgxDateTimeFormats<string> = {
    dateTimePickerInput: 'dd.MM.yyyy HH:mm',
    datePickerInput: 'dd.MM.yyyy',
    timePickerInput: 'HH:mm',
    monthPickerInput: 'MM.yyyy',
    yearPickerInput: 'yyyy',
    monthYearLabel: 'LLL yyyy',
    dateA11yLabel: 'DDD',
    monthYearA11yLabel: 'LLLL yyyy',
};

// The fields and the tokens of a format that write them, from the largest field
const FIELD_TOKENS: [keyof NgxDateTimeFields, RegExp][] = [
    ['year', /y/],
    ['month', /[ML]/],
    ['date', /d/],
    ['hours', /[Hh]/],
    ['minutes', /m/],
    ['seconds', /s/],
];

@Injectable()
export class LuxonAdapter extends DateTimeAdapter<DateTime> {
    // toFields(), fromFields(), now() and deserialize() as in the adapter with Intl

    format(fields: NgxDateTimeFields, displayFormat: string): string {
        return this.onClock(fields).toFormat(displayFormat);
    }

    parse(text: string, displayFormat: string, base: NgxDateTimeFields): NgxDateTimeFields | null {
        const parsed = DateTime.fromFormat(text, displayFormat, {
            locale: this.getLocale(),
            zone: 'utc',
        });
        if (!parsed.isValid) {
            return null;
        }
        // A field of the format comes from the text. A field that the format lacks starts its period
        // when it is smaller than the typed ones, and comes from the base when it is larger
        const read = this.toFields(parsed);
        const typed = FIELD_TOKENS.map(([, token]) => token.test(displayFormat));
        const smallest = typed.lastIndexOf(true);
        const start: NgxDateTimeFields = {
            year: base.year,
            month: 0,
            date: 1,
            hours: 0,
            minutes: 0,
            seconds: 0,
        };
        const fields = { ...start };
        FIELD_TOKENS.forEach(([field], index) => {
            fields[field] = typed[index]
                ? read[field]
                : index < smallest
                  ? base[field]
                  : start[field];
        });
        // The fields of the base and of the text may make no date: February 29 of a year that has none
        return this.onClock(fields).day === fields.date ? fields : null;
    }

    getYearRange(displayFormat: string): [number, number] | null {
        if (displayFormat.includes('yyyy')) {
            return [1000, 9999];
        }
        if (displayFormat.includes('yy')) {
            // Luxon reads 2-digit years below the cutoff as the ones of the 2000s, the others of the 1900s
            const cutoff = Settings.twoDigitCutoffYear;
            return [1900 + cutoff, 1999 + cutoff];
        }
        return null;
    }

    getYearName(year: number): string {
        return this.onClock({ year, month: 0, date: 1, hours: 0, minutes: 0, seconds: 0 }).toFormat(
            'y',
        );
    }

    getMonthNames(style: 'long' | 'short' | 'narrow'): string[] {
        return Info.months(style, { locale: this.getLocale() });
    }

    getDayOfWeekNames(style: 'long' | 'short' | 'narrow'): string[] {
        // Luxon starts the week on Monday, the picker on Sunday
        const names = Info.weekdays(style, { locale: this.getLocale() });
        return [names[6], ...names.slice(0, 6)];
    }

    getDateNames(): string[] {
        return Array.from({ length: 31 }, (_, day) =>
            this.onClock({
                year: 2017,
                month: 0,
                date: day + 1,
                hours: 0,
                minutes: 0,
                seconds: 0,
            }).toFormat('d'),
        );
    }

    // The seconds of the timer in the input; the formats of Luxon have their own clock
    override getTimerFormat(displayFormat: string, timer: NgxTimerFormat): string {
        return timer.seconds && !displayFormat.includes('s')
            ? displayFormat.replace('mm', 'mm:ss')
            : displayFormat;
    }

    override getFormatHour12(displayFormat: string): boolean | null {
        return /[Hh]/.test(displayFormat) ? displayFormat.includes('h') : null;
    }

    // The date and time on the clock in UTC, where no summer time moves them, in the locale
    private onClock(fields: NgxDateTimeFields): DateTime {
        return DateTime.fromObject(
            {
                year: fields.year,
                month: fields.month + 1,
                day: fields.date,
                hour: fields.hours,
                minute: fields.minutes,
                second: fields.seconds,
            },
            { zone: 'utc', locale: this.getLocale() },
        );
    }
}
```

```typescript
// For the whole app
bootstrapApplication(App, {
    providers: [provideNgxAdapter(LuxonAdapter, LUXON_FORMATS)],
});

// For the pickers of an element
@Directive({
    selector: '[appLuxonAdapter]',
    providers: provideNgxAdapter(LuxonAdapter, LUXON_FORMATS),
})
export class AppLuxonAdapter {}
```

```html
<!-- ngxFormats takes the tokens of Luxon as well -->
<div appLuxonAdapter [ngxFormats]="{ datePickerInput: 'd MMMM yyyy' }">
    <input [ngxDateTime]="picker" formControlName="createdAt" />
    <ngx-date-time #picker pickerType="date" />
</div>
```

### Time zones

The time zone is in the adapter only: `toFields()` gives the clock of the time zone, `fromFields()` reads
the clock there. The calendar, the timer, the input, `min`, `max` and the filter follow them.
The adapter of the [ISO 8601 strings](#iso-8601-strings) has the `timeZone` option for that.

```typescript
toFields(date: DateTime): NgxDateTimeFields {
  const zoned = date.setZone(this.zone);
  return { year: zoned.year, /* ... */ seconds: zoned.second };
}

fromFields(fields: NgxDateTimeFields): DateTime {
  return DateTime.fromObject({ year: fields.year, /* ... */ second: fields.seconds }, { zone: this.zone });
}
```

When the summer time starts, the clock skips an hour: `fromFields()` returns what the date library gives
for such a time, and the picker shows it. The arrows of the timer step over the skipped hour.
When the summer time ends, the clock shows an hour twice. `fromFields()` gets the date that the user changes
as `previous`, and may keep its offset: the native adapter does. A value that the picker does not change
is given back as it is.

## Properties for `ngx-date-time`

The default of an input marked **global** comes from the [global options](#global-options).

| Name                 | Type                          | Default             | Description                                                                                                                                                                                                                                                           |
| :------------------- | :---------------------------- | :------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pickerType`         | `dateTime`, `date`, `time`    | `dateTime`          | What the picker shows: the calendar and the timer, the calendar only, the timer only.                                                                                                                                                                                 |
| `pickerMode`         | `popup`, `dialog`             | `popup`, **global** | How the picker opens.                                                                                                                                                                                                                                                 |
| `startView`          | `month`, `year`, `multi-year` | `month`             | The view the calendar starts in.                                                                                                                                                                                                                                      |
| `yearOnly`           | boolean                       | `false`             | The calendar shows the year and multi-year views only, to select a month: the value is its first day. With `pickerType="date"` the input shows `monthPickerInput`.                                                                                                    |
| `multiYearOnly`      | boolean                       | `false`             | The calendar shows the multi-year view only, to select a year: the value is its first day. With `pickerType="date"` the input shows `yearPickerInput`.                                                                                                                |
| `showCalendarWeeks`  | boolean                       | `false`, **global** | Whether the calendar shows the week numbers, by the rule of the region of the locale: the week 1 has January 1 for `en-US`, the first Thursday (ISO 8601) for `de` and `ru-RU`.                                                                                       |
| `startAt`            | T/null                        | `null`              | The date the calendar opens at and the time the timer opens at. Without it, they are the ones of the value of the input.                                                                                                                                              |
| `endAt`              | T/null                        | `null`              | The default time of the end of a range.                                                                                                                                                                                                                               |
| `firstDayOfWeek`     | number/null                   | `null`, **global**  | The first day of the week, from 0 (Sunday) to 6 (Saturday). `null` takes it from the locale.                                                                                                                                                                          |
| `hideOtherMonths`    | boolean                       | `false`, **global** | Whether the dates of the other months at the start and the end of the month are hidden.                                                                                                                                                                               |
| `showSecondsTimer`   | boolean                       | `false`, **global** | Whether the timer shows the seconds. Without them, a time that the picker sets has 0 seconds, as a typed one.                                                                                                                                                         |
| `hour12Timer`        | boolean/null                  | `null`, **global**  | Whether the timer and the input have the 12-hour clock. `null` takes it from the locale: 12-hour for `en-US`, 24-hour for `ru-RU`. A format with its own `hour12` or `hourCycle` keeps its clock in the input, and the timer follows it when `hour12Timer` is `null`. |
| `stepHour`           | number                        | `1`, **global**     | Hours to change per step.                                                                                                                                                                                                                                             |
| `stepMinute`         | number                        | `1`, **global**     | Minutes to change per step.                                                                                                                                                                                                                                           |
| `stepSecond`         | number                        | `1`, **global**     | Seconds to change per step.                                                                                                                                                                                                                                           |
| `wrapTimer`          | boolean                       | `false`, **global** | The hour, minute and second boxes go from the max to the min and back (59 → 0) instead of carrying over to the next hour or day.                                                                                                                                      |
| `timerInputDebounce` | number                        | `750`, **global**   | Milliseconds the hour, minute and second boxes wait after typing before applying the value, `0` applies it at once.                                                                                                                                                   |
| `scrollStrategy`     | ScrollStrategy                | blocks the scroll   | The [scroll strategy](https://material.angular.dev/cdk/overlay/overview#scroll-strategies) of the open picker. **Global** for the popup, see [Dialog mode](#dialog-mode) for the dialog.                                                                              |
| `lazyValidation`     | boolean                       | `false`, **global** | Range mode: correct an inverted range only on "Set" or when the other end is activated, not on every change.                                                                                                                                                          |
| `disabled`           | boolean                       | the input's state   | Whether the picker is disabled. When not set, the picker follows the disabled state of its input.                                                                                                                                                                     |
| `opened`             | boolean                       | `false`             | Opens and closes the picker. `isOpen()` gives its state.                                                                                                                                                                                                              |
| `backdropClass`      | string/string[]               | `[]`, **global**    | Classes of the backdrop.                                                                                                                                                                                                                                              |
| `panelClass`         | string/string[]               | `[]`, **global**    | Classes of the overlay pane.                                                                                                                                                                                                                                          |

## Events for `ngx-date-time`

| Event               | Value             | Emitted when                                                                                                            |
| :------------------ | :---------------- | :---------------------------------------------------------------------------------------------------------------------- |
| `pickerOpening`     | none              | the opening starts; `opening` is `true` until `afterPickerOpen`                                                         |
| `beforePickerOpen`  | none              | the enter animation starts                                                                                              |
| `afterPickerOpen`   | none              | the enter animation is done: the picker is open                                                                         |
| `beforePickerClose` | none              | the closing starts: the leave animation; `closing` is `true` until `afterPickerClosed`                                  |
| `afterPickerClosed` | T/(T/null)[]/null | the leave animation is done: the picker is closed; gives the date or the dates selected in the picker, confirmed or not |
| `yearSelected`      | T                 | a year is picked in the multi-year view; it is the selected date only with `multiYearOnly`                              |
| `monthSelected`     | T                 | a month is picked in the year view; it is the selected date only with `yearOnly`                                        |
| `dateSelected`      | T                 | a date is selected in the calendar: a day, a month with `yearOnly`, a year with `multiYearOnly`                         |

## Properties for `input[ngxDateTime]`

| Name                | Type                                      | Default         | Description                                                                                                                                                                                                                                                                                                                 |
| :------------------ | :---------------------------------------- | :-------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ngxDateTime`       | `NgxDateTime<T>`                          | required        | The picker of the input.                                                                                                                                                                                                                                                                                                    |
| `ngxDateTimeFilter` | `(date: T \| null) => boolean`            | `null`          | Whether a date can be selected.                                                                                                                                                                                                                                                                                             |
| `disabled`          | boolean                                   | `false`         | Whether the input is disabled. A form control disables it too, `isDisabled()` gives the state.                                                                                                                                                                                                                              |
| `min`               | `<T>`                                     | `null`          | The minimum valid date time. It only narrows the years that the format takes, `minDate()` gives the one in use.                                                                                                                                                                                                             |
| `max`               | `<T>`                                     | `null`          | The maximum valid date time. It only narrows the years that the format takes, `maxDate()` gives the one in use.                                                                                                                                                                                                             |
| `maxRange`          | `NgxDateTimeDuration`                     | `null`          | Range modes: the longest range, as `{ days: 7 }`. See [The longest range](#the-longest-range). `maxRangeInUse()` gives the one in use.                                                                                                                                                                                      |
| `selectMode`        | `single`, `range`, `rangeFrom`, `rangeTo` | `single`        | `single`: one value; `range`: a range of dates; `rangeFrom`: the input shows and the picker selects the 'from' of a range only; `rangeTo`: the same for the 'to'. A `rangeFrom` and a `rangeTo` input on one form control are the two ends of one range, as are the two inside `ngxDateTimeRange`, each on its own control. |
| `rangeSeparator`    | string                                    | `-`, **global** | The text between the 'from' and the 'to' in the input, in the range modes.                                                                                                                                                                                                                                                  |
| `required`          | boolean                                   | `false`         | Range modes: both ends are required.                                                                                                                                                                                                                                                                                        |
| `value`             | T/null                                    | not set         | The value of the single mode, without a form. `currentValue()` gives the value in use.                                                                                                                                                                                                                                      |
| `values`            | (T/null)[]                                | not set         | The 'from' and the 'to' of the range modes, without a form. `currentValues()` gives the values in use.                                                                                                                                                                                                                      |

## Events for `input[ngxDateTime]`

Both give an `NgxDateTimeInputEvent<T>`: `source` the directive, `value` the value, `input` the input element.

| Event            | Emitted when                                                                                |
| :--------------- | :------------------------------------------------------------------------------------------ |
| `dateTimeChange` | the value is committed: the `change` event of the input, or a value confirmed in the picker |
| `dateTimeInput`  | the value changes: on typing, or a value confirmed in the picker                            |

### Validation

The input validates its form control:

| Error                      | When                                                                                                                                |
| :------------------------- | :---------------------------------------------------------------------------------------------------------------------------------- |
| `ngxDateTimeParse`         | the typed text is not a date, the model is `null`                                                                                   |
| `ngxDateTimeMin`           | the value, or the 'from' of a complete range, is before `min`                                                                       |
| `ngxDateTimeMax`           | the value, or the 'to' of a complete range, is after `max`                                                                          |
| `ngxDateTimeFilter`        | single mode and a range on two controls: the value does not pass `ngxDateTimeFilter`                                                |
| `ngxDateTimeRange`         | range modes: the 'from' is after the 'to'                                                                                           |
| `ngxDateTimeMaxRange`      | range modes with `maxRange`: the 'to' is later than the 'from' and `maxRange`; the error has `maxRange` and `actual`, the two dates |
| `ngxRequiredDateTimeRange` | range modes with `required`: the 'from' or the 'to' is missing; no error for a control value of `null`                              |

A text that is not a date gives `ngxDateTimeParse` together with `required` of `Validators.required`,
as the model is `null`: show the message of `ngxDateTimeParse` first.

`min` and `max` are compared as the picker shows the value: a picker of dates (`pickerType="date"`) compares
the days, the days of `min` and `max` are valid whatever their time. A picker of times compares the times of
the day, whatever the dates. A picker of the date and the time compares both.

## Properties for `[ngxDateTimeTrigger]`

| Name                 | Type             | Default            | Description                                                                        |
| :------------------- | :--------------- | :----------------- | :--------------------------------------------------------------------------------- |
| `ngxDateTimeTrigger` | `NgxDateTime<T>` | `null`             | The picker the trigger opens.                                                      |
| `disabled`           | boolean          | the picker's state | Whether the trigger is disabled. When not set, it follows the state of the picker. |

A disabled trigger has the `ngx-dt-trigger-disabled` class, a button is disabled itself: the trigger is
an element of the application, its styles are the application's.

## Properties for `ngx-date-time-inline`

The inline picker has the inputs of `ngx-date-time` that do not concern the popup and the dialog:
`pickerType`, `startView`, `yearOnly`, `multiYearOnly`, `showCalendarWeeks`, `startAt`, `endAt`, `firstDayOfWeek`,
`hideOtherMonths`, `showSecondsTimer`, `hour12Timer`, `stepHour`, `stepMinute`, `stepSecond`, `wrapTimer`,
`timerInputDebounce` and `lazyValidation`, with the same global options. And these:

| Name                | Type                                      | Default  | Description                                                                                                      |
| :------------------ | :---------------------------------------- | :------- | :--------------------------------------------------------------------------------------------------------------- |
| `disabled`          | boolean                                   | `false`  | Whether the picker is disabled: its buttons, timer inputs and days are disabled. A form control disables it too. |
| `ngxDateTimeFilter` | `(date: T \| null) => boolean`            | `null`   | Whether a date can be selected.                                                                                  |
| `min`               | `<T>`                                     | `null`   | The minimum valid date time.                                                                                     |
| `max`               | `<T>`                                     | `null`   | The maximum valid date time.                                                                                     |
| `maxRange`          | `NgxDateTimeDuration`                     | `null`   | Range modes: the longest range, as `{ days: 7 }`. See [The longest range](#the-longest-range).                   |
| `selectMode`        | `single`, `range`, `rangeFrom`, `rangeTo` | `single` | The select mode, as of `input[ngxDateTime]`.                                                                     |
| `value`             | T/null                                    | not set  | The value of the single mode, without a form. `selected()` gives the value in use.                               |
| `values`            | (T/null)[]                                | not set  | The 'from' and the 'to' of the range modes, without a form. `selecteds()` gives the values in use.               |

It has the `yearSelected`, `monthSelected` and `dateSelected` events of `ngx-date-time`, and `valueChange` and
`valuesChange`: the value selected in the picker, so `[(value)]` and `[(values)]` work without a form.
They do not emit for a value set through the inputs or a form.

## Global options

`provideNgxDateTime` works on any level: in the application config, in the `providers` of a route and of a component.
The options of a level go over the ones of the level above, so a level gives only what it changes.
An input set on the element wins over all of them.

```typescript
// app.config.ts
providers: [
    provideNgxNativeDateAdapter(),
    provideNgxDateTime({ showSecondsTimer: true, hour12Timer: true, firstDayOfWeek: 1 }),
]

// A route: showSecondsTimer stays true for its pages
{
    path: 'reports',
    providers: [provideNgxDateTime({ stepMinute: 15 })],
    loadComponent: () => import('./reports.page').then(m => m.ReportsPage),
}

// A component: for the pickers inside it
@Component({
    providers: [provideNgxDateTime({ pickerMode: 'dialog' })],
})
export class ReportsPage {}
```

```html
<!-- One picker -->
<ngx-date-time [stepMinute]="1" />
```

| Option               | Type                                        | Default           | Inputs it is the default of                                                              |
| :------------------- | :------------------------------------------ | :---------------- | :--------------------------------------------------------------------------------------- |
| `multiYear`          | `{ yearsPerRow: number, yearRows: number }` | `3` and `7`       | The grid of the multi-year view, no input. Either of the two numbers can be given alone. |
| `rangeSeparator`     | string                                      | `-`               | `rangeSeparator` of `input[ngxDateTime]`                                                 |
| `pickerMode`         | `popup`, `dialog`                           | `popup`           | `pickerMode` of `ngx-date-time`                                                          |
| `panelClass`         | string/string[]                             | `[]`              | `panelClass` of `ngx-date-time`                                                          |
| `backdropClass`      | string/string[]                             | `[]`              | `backdropClass` of `ngx-date-time`                                                       |
| `scrollStrategy`     | `() => ScrollStrategy`                      | blocks the scroll | `scrollStrategy` of `ngx-date-time`, for the popup. A factory, `inject()` works in it.   |
| `lazyValidation`     | boolean                                     | `false`           | `lazyValidation` of `ngx-date-time` and `ngx-date-time-inline`                           |
| `firstDayOfWeek`     | number/null                                 | `null` (locale)   | `firstDayOfWeek` of the pickers, the calendar and the month view                         |
| `hideOtherMonths`    | boolean                                     | `false`           | `hideOtherMonths` of the pickers, the calendar and the month view                        |
| `showCalendarWeeks`  | boolean                                     | `false`           | `showCalendarWeeks` of the pickers, the calendar and the month view                      |
| `hour12Timer`        | boolean/null                                | `null` (locale)   | `hour12Timer` of the pickers, the timer and `ngx-hour-input`                             |
| `showSecondsTimer`   | boolean                                     | `false`           | `showSecondsTimer` of the pickers and the timer                                          |
| `stepHour`           | number                                      | `1`               | `stepHour` of the pickers and the timer, `step` of `ngx-hour-input`                      |
| `stepMinute`         | number                                      | `1`               | `stepMinute` of the pickers and the timer                                                |
| `stepSecond`         | number                                      | `1`               | `stepSecond` of the pickers and the timer                                                |
| `wrapTimer`          | boolean                                     | `false`           | `wrapTimer` of the pickers and the timer, `wrap` of the timer box                        |
| `timerInputDebounce` | number                                      | `750`             | `timerInputDebounce` of the pickers and the timer, `inputDebounce` of the timer box      |

```typescript
provideNgxDateTime({
    scrollStrategy: () => inject(Overlay).scrollStrategies.reposition(),
});
```

`NGX_DATE_TIME_OPTIONS` is the token of the options, for code that reads the options in use.

## Dialog mode

With `pickerMode="dialog"` the picker opens in a [CDK dialog](https://material.angular.dev/cdk/dialog/overview)
that has the `ngx-dt-dialog` class on its pane.

The dialog follows the dialog config of the project, the `DEFAULT_DIALOG_CONFIG` token of the CDK:
closing with Escape and with a backdrop click, closing on navigation, restoring the focus, the scroll strategy.
The picker sets only:

- the classes: the ones of the config, `ngx-dt-dialog`, the ones of the `panelClass` and `backdropClass` inputs;
- the scroll strategy, when the `scrollStrategy` input is set;
- the direction, the one of the place of the picker, see [Right to left](#right-to-left);
- the `viewContainerRef`, the one of the picker;
- `autoFocus: false`, the picker focuses its active date itself;
- `ariaModal: true` and `ariaLabel`, the `pickerLabel` of the [labels](#labels).

The `panelClass` is on the overlay pane, in the popup and in the dialog alike. The surface of the picker
is the `.ngx-dt-container` element in the pane, the enter and leave animations play on it: give a border,
a shadow or a background to `.my-panel .ngx-dt-container`, not to `.my-panel`, so that they animate with the picker.

The picker does not read `MAT_DIALOG_DEFAULT_OPTIONS`, the defaults of the dialogs of Angular Material.

Escape and a backdrop click play the leave animation of the picker before the dialog closes, navigation closes it at once.
A `closePredicate` of the config is kept: the picker asks it before it closes the dialog on Escape and a backdrop click.

The dialog is as large as the popup: its calendar is `--ngx-dt-dialog-width` wide, `18.5em`, see [Theming](#theming). On a phone,
the `Handset` breakpoints of the CDK (below 600px in the portrait orientation, below 960px in the landscape one),
it takes the whole screen, its calendar is up to `25em` wide in the middle. What does not fit in the height of
the screen scrolls inside the dialog, the Cancel and Set buttons stay at its bottom.

## Theming

The look of the picker is a set of CSS variables, its tokens: `--ngx-dt-<name>`. Set them on any element
around the picker: `:root` for the whole application, the class of a theme, the `panelClass` of a picker for its
popup or dialog (they are overlays, out of the place of the picker), or `ngx-date-time-inline`.

```css
:root {
    --ngx-dt-primary: #00796b;
}

.dark-theme {
    --ngx-dt-primary: #9fa8da;
    --ngx-dt-surface: #424242;
    --ngx-dt-on-surface: #fff;
}
```

The base tokens give the colors, the corners and the font of all the parts: a theme sets a few of them.
A token of a part changes that part only, its default comes from the base ones.

With Sass, `overrides` sets the tokens and checks their names:

```scss
@use '@dintecom/ngx-datetime-picker/theming' as ngx-dt;

html {
    @include ngx-dt.overrides(
        (
            primary: #00796b,
            surface-shape: 8px,
        )
    );
}

.dark-theme {
    @include ngx-dt.overrides(ngx-dt.$dark-tokens);
}
```

`ngx-dt.$dark-tokens` is a dark theme. `ngx-dt.$material-tokens` takes the colors, the corners and the font
of an Angular Material 3 theme, the `--mat-sys-*` variables of `mat.theme`.

The styles of the picker come with its components, after the global styles of the application. A rule of
the application for a class of the picker needs one class more than the rule of the picker, as
`.my-panel .ngx-dt-container`. A token needs none.

### Base tokens

| Token                | Default               | Of                                                               |
| :------------------- | :-------------------- | :--------------------------------------------------------------- |
| `primary`            | `#3f51b5`             | the selected dates, the range, AM/PM, the Cancel and Set buttons |
| `on-primary`         | `#fff`                | the text on `primary`                                            |
| `surface`            | `#fff`                | the background                                                   |
| `on-surface`         | `rgba(0, 0, 0, 0.87)` | the text                                                         |
| `on-surface-variant` | 46% of `on-surface`   | the weekdays, the dates that cannot be selected                  |
| `outline`            | 57% of `on-surface`   | the frame of the inputs of the timer                             |
| `outline-variant`    | 14% of `on-surface`   | the lines between the parts                                      |
| `control-shape`      | `3px`                 | the period button, the inputs of the timer, AM/PM                |
| `surface-shape`      | `4px`                 | the popup, the dialog, the inline picker, the hint of a date     |
| `text-font`          | the font of the page  | the font                                                         |

A share of a color, as 46% of `on-surface`, is that color over transparency: it shows on any background.

### The container

| Token                                  | Default                                 | Of                                                                        |
| :------------------------------------- | :-------------------------------------- | :------------------------------------------------------------------------ |
| `container-background`                 | `surface`                               | the background, a gradient too                                            |
| `container-text-color`                 | `on-surface`                            | the text                                                                  |
| `container-text-size`                  | `1rem`                                  | the size of the whole picker: its parts are in `em`                       |
| `container-shape`                      | `surface-shape`                         | the corners of the popup and of the inline picker                         |
| `container-elevation-shadow`           | a shadow                                | the popup and the inline picker                                           |
| `dialog-container-shape`               | `surface-shape`                         | the corners of the dialog, none on a phone                                |
| `dialog-container-elevation-shadow`    | a shadow                                | the dialog                                                                |
| `dialog-width`                         | `18.5em`, on a phone `min(100vw, 25em)` | the calendar and the timer of the dialog, see [Dialog mode](#dialog-mode) |
| `enter-animation-duration`             | `400ms`                                 | the opening, see [Animation](#animation)                                  |
| `leave-animation-duration`             | `100ms`                                 | the closing                                                               |
| `divider-color`                        | `outline-variant`                       | the lines between the parts                                               |
| `icon-button-shape`                    | `calendar-date-shape`                   | the arrows of the calendar and the timer, under the pointer               |
| `control-hover-state-background-color` | 14% of `on-surface`                     | a button under the pointer or with the focus of the keyboard              |

### The calendar

| Token                                              | Default                                      | Of                                                                                                                             |
| :------------------------------------------------- | :------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------- |
| `calendar-period-button-text-color`                | `on-surface`                                 | the month or the years above the view                                                                                          |
| `calendar-navigation-button-icon-color`            | `on-surface`                                 | the arrows                                                                                                                     |
| `calendar-header-text-color`                       | `on-surface-variant`                         | the weekdays, the years over the years                                                                                         |
| `calendar-week-number-text-color`                  | `on-surface`                                 | the week numbers                                                                                                               |
| `calendar-date-text-color`                         | `on-surface`                                 | the days, the months and the years                                                                                             |
| `calendar-date-shape`                              | `999px`, a circle                            | the dates and the ends of a range: a length, a percentage is of the width and the height, an oval on the wide months and years |
| `calendar-date-selected-state-background-color`    | `primary`                                    | a selected date                                                                                                                |
| `calendar-date-selected-state-text-color`          | 85% of `on-primary`                          | its text                                                                                                                       |
| `calendar-date-today-outline-color`                | 45% of the color of the text                 | the ring of today                                                                                                              |
| `calendar-date-today-selected-state-outline-color` | `calendar-date-selected-state-text-color`    | the ring of today when it is selected                                                                                          |
| `calendar-date-hover-state-background-color`       | 5% of `on-surface`                           | a date under the pointer                                                                                                       |
| `calendar-date-focus-state-background-color`       | `calendar-date-hover-state-background-color` | the date with the focus of the keyboard                                                                                        |
| `calendar-date-disabled-state-text-color`          | `on-surface-variant`                         | a date that cannot be selected                                                                                                 |
| `calendar-date-disabled-state-hatch-color`         | 25% of the color of the text                 | its hatching                                                                                                                   |
| `calendar-date-in-range-state-background-color`    | 20% of `primary`                             | the band of the selected range                                                                                                 |
| `calendar-date-preview-state-background-color`     | 12% of `primary`                             | the band of the range that a click would select                                                                                |
| `calendar-date-preview-state-outline-color`        | `primary`                                    | the dashed circle of its end under the pointer                                                                                 |
| `tooltip-background-color`                         | `rgba(33, 33, 33, 0.92)`                     | the hint of a date that cannot be selected                                                                                     |
| `tooltip-text-color`                               | `#fff`                                       | its text                                                                                                                       |
| `tooltip-shape`                                    | `surface-shape`                              | its corners                                                                                                                    |
| `tooltip-text-size`                                | `0.75rem`                                    | the size of its text                                                                                                           |

### The timer, the range and the buttons

| Token                                         | Default                                | Of                                           |
| :-------------------------------------------- | :------------------------------------- | :------------------------------------------- |
| `timer-input-text-color`                      | `on-surface`                           | the hours, the minutes and the seconds       |
| `timer-input-background-color`                | `transparent`                          | the background of their inputs               |
| `timer-input-outline-color`                   | `outline`                              | the frame of the inputs                      |
| `timer-input-focus-state-outline-color`       | `primary`                              | the frame of the input with the focus        |
| `timer-input-disabled-state-text-color`       | 44% of `on-surface`                    | a disabled input and AM/PM                   |
| `timer-input-disabled-state-background-color` | 4% of `on-surface`                     | their background                             |
| `timer-input-shape`                           | `control-shape`                        | the corners of the inputs and of AM/PM       |
| `timer-hour12-color`                          | `primary`                              | AM/PM, its background under the pointer      |
| `range-info-active-text-color`                | `primary`                              | the end of the range that the picker selects |
| `action-button-text-color`                    | `primary`                              | the Cancel and Set buttons                   |
| `action-button-hover-state-background-color`  | `control-hover-state-background-color` | a Cancel or Set button under the pointer     |

## Localization and DateTime Format

The locale is `NGX_DATE_TIME_LOCALE`, the `LOCALE_ID` of the application by default.
`setLocale()` of the injected `DateTimeAdapter` changes it while the application runs.
The calendar is a provider or a directive, see [Calendars](#calendars).
The formats are `NGX_DATE_TIME_FORMATS`, see [Choose a date implementation](#choose-a-date-implementation).

### Calendars

The picker shows the Gregorian calendar by default, with the names and the digits of the locale: `۲۰۲۶/۲/۱۳` and
`فوریه` in `fa`, `١٣‏/٢‏/٢٠٢٦` in `ar-EG`. The days, the years, the week numbers and the timer are in these digits.
The input and the timer take them typed, as the Latin ones. A locale such as `ar-EG-u-nu-latn` gives the Latin digits.

Any calendar of `Intl` is given as the adapters are: by a provider on any level, or by a directive to the pickers
of an element, their popups and dialogs too. The locale and the calendar are independent: the Persian calendar
in `fa` or in `en-US`. The locale gives no calendar: `fa`, `th` and a locale with `-u-ca-` show the Gregorian one
without a provider or a directive.

| Directive                | Class to import        | Provider                        | Calendar                           |
| :----------------------- | :--------------------- | :------------------------------ | :--------------------------------- |
| `[ngxIntlCalendar]="id"` | `NgxIntlCalendar`      | `provideNgxIntlCalendar(id)`    | a calendar of `Intl`, by its id    |
| `ngxGregorianCalendar`   | `NgxGregorianCalendar` | `provideNgxGregorianCalendar()` | the Gregorian one, the default one |

```html
<div ngxIntlCalendar="persian">
    <input [ngxDateTime]="picker" formControlName="birthday" />
    <ngx-date-time #picker pickerType="date" />
</div>
```

The ids are the ones of CLDR: `persian`, `islamic-umalqura`, `islamic-civil`, `hebrew`, `chinese`, `dangi`,
`japanese`, `buddhist`, `roc`, `coptic`, `ethiopic`, `indian`. An id that `Intl` has not gives the Gregorian calendar,
with a warning in the development mode. The calendar of the directive may change.

The value stays the one of the adapter, a `Date` of the native adapter, an ISO 8601 string of the strings one.
The calendar changes what the picker shows:

- the input writes and reads the dates of the calendar, `1/1/1405 AP` for March 21, 2026 in `en-US`;
- the views show its months and years: 13 months in a leap year of the Hebrew calendar, a leap month of the Chinese one,
  the eras of the Japanese one, `令和8年`;
- `yearOnly` picks the first day of a month of the calendar, `multiYearOnly` the first day of its year;
- a year of all its digits is any year of the calendar, a 2-digit one is in the hundred around the current one,
  in the era of the text in the Japanese calendar;
- the week numbers are the ones of the Gregorian year: the calendars whose year is the Gregorian one, from January 1,
  show them, `buddhist`, `japanese`, `roc`, the other ones show none.

An input takes the calendar of its picker, as the formats: a directive around the input alone changes nothing.
The adapters that extend `IntlDateTimeAdapter` write the texts in the calendars of `Intl`. An adapter with its own
formats writes them in the calendars of `supportsCalendar()`, see [Another date library](#another-date-library).
The pickers warn in the development mode about a calendar that their adapter does not support.

A calendar that `Intl` has not is a class that extends `DateTimeCalendar`, provided with `provideNgxCalendar()`:

```typescript
@Injectable()
export class MyCalendar extends DateTimeCalendar {
    readonly id = 'my-calendar';
    // The day of the calendar of a Gregorian date, and back: the year, the month from 0, the date from 1
    toCalendarDate(fields: NgxDateTimeFields): NgxCalendarDate {
        /* ... */
    }
    fromCalendarDate(date: NgxCalendarDate): NgxDateTimeFields {
        /* ... */
    }
    getMonthsInYear(year: number): number {
        /* ... */
    }
    getDaysInMonth(year: number, month: number): number {
        /* ... */
    }
    // Whether the month view shows the week numbers, the ones of the Gregorian year:
    // true for a calendar whose year is the Gregorian one, from January 1
    supportsWeekNumbers(): boolean {
        /* ... */
    }
}

// providers: provideNgxCalendar(MyCalendar), in a directive too
```

The adapter writes its texts by the `id`. The adapters that extend `IntlDateTimeAdapter` write the calendars of `Intl`:
a calendar with another id needs an adapter that supports it, its texts are Gregorian otherwise.

### First day of the week

The first day of the week of the locale comes from the week info of `Intl.Locale` (`getWeekInfo()`).
A locale without a region takes the likely region of its language: `en` is `en-US`, Sunday.
A browser without `getWeekInfo()` starts the week on Sunday.

### Right to left

The picker takes the direction of its place, the `Directionality` of the CDK: the `dir` attribute of the document,
or the `Dir` directive of `@angular/cdk/bidi` on an element around the picker. The popup and the dialog take it too,
though they are out of the page:

```html
<div dir="rtl">
    <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="date" />
    <ngx-date-time #picker />
</div>
```

The component imports `Dir` or `BidiModule`: without it the `dir` attribute turns the page around, but the picker
does not see it. Right to left the arrows of the calendar point the other way, and the left and right keys swap.
The time is still written hours first, with AM/PM before it, as in the text of the input.

### Labels

The labels of the picker (the buttons and the labels for screen readers) are in `NgxDateTimeIntl`.
They are a signal, `labels`, of the type `NgxDateTimeLabels`. Translate them with a subclass, on any level:

```typescript
@Injectable()
export class FrenchIntl extends NgxDateTimeIntl {
    override readonly labels = signal({
        ...NGX_DATE_TIME_DEFAULT_LABELS,
        cancelBtnLabel: 'Annuler',
        setBtnLabel: 'Valider',
    });
}

// providers: [{ provide: NgxDateTimeIntl, useClass: FrenchIntl }]
```

Change them while the application runs, e.g. with the language; the open pickers show the new labels at once:

```typescript
const intl = inject(NgxDateTimeIntl);
intl.labels.set(FRENCH_LABELS); // all the labels of a language, NgxDateTimeLabels
intl.labels.update(labels => ({ ...labels, cancelBtnLabel: 'Annuler' }));
```

`minDateLabel`, `maxDateLabel`, `maxRangeStartLabel` and `maxRangeEndLabel` are the hints of the days that
cannot be selected, `{date}` is the bound. A day that `ngxDateTimeFilter` rejects has no hint: its reason is
the application's.

`pickerLabel` names the popup and the dialog for the screen readers.
`hour12AMLabel` and `hour12PMLabel` are `null` by default: the AM/PM button takes the names of the locale,
as the input does (`AM` and `PM` for `en-US`, `ص` and `م` for `ar-EG`). Labels given for them replace these names.

## Development

```bash
npm start          # the demo, at http://localhost:4200
npm test           # the tests of the library
npm run test:schematics  # the tests of the ng update migration
npm run test:styles      # the tests of the stylesheets and the theming
npm run lint
npm run build:lib  # the package, in dist/picker
```

The demo is in `src`: a tab is a file in `src/app/demos` and a route in `src/app/app.routes.ts`.

The commit messages follow the [Angular convention](https://github.com/angular/angular/blob/main/contributing-docs/commit-message-guidelines.md),
a hook checks them on commit.

`npm run release:patch`, `release:minor` or `release:major` writes the section of the version in `CHANGELOG.md`
from the commits, commits it and tags it; a pushed tag publishes the version. A change of the behavior that
the application cannot undo goes in a footer of its commit, one line each:

```
fix: days of min and max in a picker of dates

Behavior change: a picker of dates compares the days of min and max, whatever their time.
```

## License

MIT

## Author

Maintained by Artem Tarasov. The library is a fork of
[danielmoncada/date-time-picker](https://github.com/danielmoncada/date-time-picker) by Daniel Moncada,
itself a fork of [DanielYKPan/date-time-picker](https://github.com/DanielYKPan/date-time-picker),
the original by Daniel YK Pan. The standalone components, the zoneless support and the demo with tabs come from
[Nesho-Developer/date-time-picker](https://github.com/Nesho-Developer/date-time-picker).
