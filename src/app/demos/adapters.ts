import { DatePipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
    NgxDateTime,
    NgxDateTimeInput,
    NgxDateTimeTrigger,
    NgxFormats,
    NgxIsoStringAdapter,
    NgxUnixTimestampAdapter,
} from '../../../projects/picker/src/public-api';
import { Code, html, ts } from '../code';
import { controlValue } from '../control-value';

const CODE = {
    nativeDateAdapter: [
        ts`// The value is a Date
bootstrapApplication(App, {
  providers: [provideNgxNativeDateAdapter()]
});`,
        html`
            <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="date" />
            <ngx-date-time #picker />
        `,
    ],
    unixTimestampAdapter: [
        html`
            <!-- The pickers inside get the Unix timestamp adapter, for the whole app: provideNgxUnixTimestampAdapter() -->
            <div ngxUnixTimestampAdapter>
                <input
                    [ngxDateTime]="picker"
                    [ngxDateTimeTrigger]="picker"
                    [formControl]="timestamp"
                />
                <ngx-date-time #picker />
            </div>
        `,
        ts`timestamp = new FormControl<number | null>(null);`,
    ],
    isoStrings: [
        html`
            <!-- The pickers inside get the adapter of the strings, the input takes its options -->
            <div [ngxIsoStringAdapter]="{ timeZone: timeZone() }">
                <input
                    [ngxDateTime]="picker"
                    [ngxDateTimeTrigger]="picker"
                    [formControl]="opensAt"
                />
                <ngx-date-time #picker />
            </div>

            <div [ngxIsoStringAdapter]="{ kind: 'date' }">
                <input
                    [ngxDateTime]="datePicker"
                    [ngxDateTimeTrigger]="datePicker"
                    [formControl]="birthday"
                />
                <ngx-date-time #datePicker pickerType="date" />
            </div>

            <div [ngxIsoStringAdapter]="{ kind: 'time' }">
                <input
                    [ngxDateTime]="timePicker"
                    [ngxDateTimeTrigger]="timePicker"
                    [formControl]="alarm"
                />
                <ngx-date-time #timePicker pickerType="time" />
            </div>
        `,
        ts`// The time zone of the place, the one of the browser when it is not given
readonly timeZone = signal('America/New_York');
readonly opensAt = new FormControl<string | null>('2026-12-09T09:36:33.9817231-05:00');
readonly birthday = new FormControl<string | null>('2026-12-09');
readonly alarm = new FormControl<string | null>('09:36:33.9823079');

// For the whole app, the options are the second argument
provideNgxIsoStringAdapter(undefined, { timeZone: 'America/New_York' })`,
    ],
    customFormats: ts`import {
  provideNgxNativeDateAdapter,
  NgxIntlFormats
} from '@dintecom/ngx-datetime-picker';

// The formats of the native adapter are Intl.DateTimeFormatOptions
const customFormats: Partial<NgxIntlFormats> = {
  dateTimePickerInput: { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' },
  datePickerInput: { year: 'numeric', month: 'short', day: 'numeric' }
};

bootstrapApplication(App, {
  providers: [
    provideNgxNativeDateAdapter(customFormats)
  ]
});`,
    ngxFormats: html`
        <!-- The adapter stays, the formats given replace the ones of the place. monthStyle is a signal -->
        <div
            [ngxFormats]="{ datePickerInput: { year: 'numeric', month: monthStyle(), day: 'numeric' } }"
        >
            <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="date" />
            <ngx-date-time #picker pickerType="date" />
        </div>

        <!-- With an adapter directive on the same element -->
        <div [ngxIsoStringAdapter]="{ kind: 'date' }" [ngxFormats]="formats">
            <!-- An input and its picker -->
        </div>
    `,
    twoDigitFormats: ts`provideNgxNativeDateAdapter({
  dateTimePickerInput: {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit'
  },
  datePickerInput: { year: 'numeric', month: '2-digit', day: '2-digit' }
})`,
    secondsFormat: ts`provideNgxNativeDateAdapter({
  timePickerInput: {
    hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true
  }
})`,
    longMonthFormat: ts`provideNgxNativeDateAdapter({
  monthYearLabel: { year: 'numeric', month: 'long' }
})`,
    monthAndYearFormats: ts`provideNgxNativeDateAdapter({
  monthPickerInput: { year: 'numeric', month: 'long' },  // September 2026
  yearPickerInput: { year: 'numeric' }                  // 2026, the default
})`,
    intlLuxonAdapter: [
        ts`// Intl writes and reads the texts and the names, four methods are left
@Injectable()
export class LuxonAdapter extends IntlDateTimeAdapter<DateTime> {
  toFields(date: DateTime): NgxDateTimeFields {
    return {
      year: date.year, month: date.month - 1, date: date.day,
      hours: date.hour, minutes: date.minute, seconds: date.second
    };
  }

  fromFields(fields: NgxDateTimeFields): DateTime {
    return DateTime.fromObject({
      year: fields.year, month: fields.month + 1, day: fields.date,
      hour: fields.hours, minute: fields.minutes, second: fields.seconds
    });
  }

  now(): DateTime {
    return DateTime.now();
  }

  deserialize(value: unknown): DateTime | null {
    return DateTime.isDateTime(value) && value.isValid ? value : null;
  }
}

// For the whole app: the formats of Intl fit the adapter
bootstrapApplication(App, {
  providers: [provideNgxAdapter(LuxonAdapter)]
});

// For the pickers of an element: a directive, as the adapter directives of the library
@Directive({
  selector: '[appLuxonAdapter]',
  providers: provideNgxAdapter(LuxonAdapter)
})
export class AppLuxonAdapter {}`,
        html`
            <div appLuxonAdapter [ngxFormats]="formats">
                <input
                    [ngxDateTime]="picker"
                    [ngxDateTimeTrigger]="picker"
                    [formControl]="createdAt"
                />
                <ngx-date-time #picker />
            </div>
        `,
    ],
    luxonAdapter: ts`import { DateTime, Info, Settings } from 'luxon';

// The formats of Luxon: the tokens of toFormat()
export const LUXON_FORMATS: NgxDateTimeFormats<string> = {
  dateTimePickerInput: 'dd.MM.yyyy HH:mm',
  datePickerInput: 'dd.MM.yyyy',
  timePickerInput: 'HH:mm',
  monthPickerInput: 'MM.yyyy',
  yearPickerInput: 'yyyy',
  monthYearLabel: 'LLL yyyy',
  dateA11yLabel: 'DDD',
  monthYearA11yLabel: 'LLLL yyyy'
};

// The fields and the tokens of a format that write them, from the largest field
const FIELD_TOKENS: [keyof NgxDateTimeFields, RegExp][] = [
  ['year', /y/], ['month', /[ML]/], ['date', /d/], ['hours', /[Hh]/], ['minutes', /m/], ['seconds', /s/]
];

@Injectable()
export class LuxonAdapter extends DateTimeAdapter<DateTime> {
  // toFields(), fromFields(), now() and deserialize() as in the adapter with Intl

  format(fields: NgxDateTimeFields, displayFormat: string): string {
    return this.onClock(fields).toFormat(displayFormat);
  }

  parse(text: string, displayFormat: string, base: NgxDateTimeFields): NgxDateTimeFields | null {
    const parsed = DateTime.fromFormat(text, displayFormat, { locale: this.getLocale(), zone: 'utc' });
    if (!parsed.isValid) {
      return null;
    }
    // A field of the format comes from the text. A field that the format lacks starts its period
    // when it is smaller than the typed ones, and comes from the base when it is larger
    const read = this.toFields(parsed);
    const typed = FIELD_TOKENS.map(([, token]) => token.test(displayFormat));
    const smallest = typed.lastIndexOf(true);
    const start: NgxDateTimeFields = { year: base.year, month: 0, date: 1, hours: 0, minutes: 0, seconds: 0 };
    const fields = { ...start };
    FIELD_TOKENS.forEach(([field], index) => {
      fields[field] = typed[index] ? read[field] : index < smallest ? base[field] : start[field];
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
    return this.onClock({ year, month: 0, date: 1, hours: 0, minutes: 0, seconds: 0 }).toFormat('y');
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
      this.onClock({ year: 2017, month: 0, date: day + 1, hours: 0, minutes: 0, seconds: 0 }).toFormat('d')
    );
  }

  // The date and time on the clock in UTC, where no summer time moves them, in the locale
  private onClock(fields: NgxDateTimeFields): DateTime {
    return DateTime.fromObject(
      {
        year: fields.year, month: fields.month + 1, day: fields.date,
        hour: fields.hours, minute: fields.minutes, second: fields.seconds
      },
      { zone: 'utc', locale: this.getLocale() }
    );
  }
}`,
    luxonAdapterProviders: [
        ts`// The same providers as of the adapter with Intl, with the formats: for the whole app and in the directive
provideNgxAdapter(LuxonAdapter, LUXON_FORMATS)`,
        html`
            <!-- ngxFormats takes the tokens of Luxon as well -->
            <div appLuxonAdapter [ngxFormats]="{ datePickerInput: 'd MMMM yyyy' }">
                <input
                    [ngxDateTime]="picker"
                    [ngxDateTimeTrigger]="picker"
                    [formControl]="createdAt"
                />
                <ngx-date-time #picker pickerType="date" />
            </div>
        `,
    ],
};

@Component({
    selector: 'app-adapters',
    imports: [
        Code,
        ReactiveFormsModule,
        DatePipe,
        NgxDateTime,
        NgxDateTimeTrigger,
        NgxDateTimeInput,
        NgxFormats,
        NgxIsoStringAdapter,
        NgxUnixTimestampAdapter,
    ],
    template: `
        <div class="demo-container boxed-hints">
            <h2 class="demo-title">🔄 Date Adapters & Formats</h2>
            <p class="demo-description">
                Work with different date implementations and custom formats.
            </p>

            <section class="demo-section">
                <h3>📅 Native Date Adapter</h3>
                <p class="hint">
                    The value is a JavaScript Date. The library needs one adapter, this demo app
                    provides this one.
                </p>
                <div class="input-group">
                    <label for="native-date">Select date using Native Date:</label>
                    <input
                        id="native-date"
                        [formControl]="nativeDateControl"
                        [ngxDateTime]="dt1"
                        [ngxDateTimeTrigger]="dt1"
                        placeholder="Choose date"
                    />
                    <ngx-date-time #dt1 />
                    @if (nativeDate()) {
                        <div class="result-card">
                            <h4>Native Date Object Details</h4>
                            <div class="detail-grid">
                                <div class="detail-item">
                                    <span class="detail-label">Full Date:</span>
                                    <span class="detail-value">
                                        {{ nativeDate() | date: 'full' }}
                                    </span>
                                </div>
                                <div class="detail-item">
                                    <span class="detail-label">ISO String:</span>
                                    <span class="detail-value">
                                        {{ nativeDate()?.toISOString() }}
                                    </span>
                                </div>
                                <div class="detail-item">
                                    <span class="detail-label">Timestamp:</span>
                                    <span class="detail-value">
                                        {{ nativeDate()?.getTime() }} ms
                                    </span>
                                </div>
                                <div class="detail-item">
                                    <span class="detail-label">Type:</span>
                                    <span class="detail-value code-badge">Date</span>
                                </div>
                            </div>
                        </div>
                    }
                </div>
                <app-code [code]="code.nativeDateAdapter" />
            </section>

            <section class="demo-section">
                <h3>⏱️ Unix Timestamp Adapter</h3>
                <p class="hint">
                    The value is a number of milliseconds since the Epoch, as many APIs send it. The
                    dates are shown in the time zone of the browser.
                </p>
                <div class="info-box">
                    <strong>Where to provide:</strong>
                    an adapter works in the application config, in the
                    <code>providers</code>
                    of a route and of a component. Here a directive gives it to the pickers inside
                    its element, the rest of the app keeps the native one.
                </div>
                <div class="input-group" ngxUnixTimestampAdapter>
                    <label for="timestamp">Select a date as a timestamp:</label>
                    <input
                        id="timestamp"
                        [formControl]="timestampControl"
                        [ngxDateTime]="dt2"
                        [ngxDateTimeTrigger]="dt2"
                        placeholder="Choose date"
                    />
                    <ngx-date-time #dt2 />
                    @if (timestamp() !== null) {
                        <div class="result-card">
                            <h4>Timestamp Details</h4>
                            <div class="detail-grid">
                                <div class="detail-item">
                                    <span class="detail-label">Value:</span>
                                    <span class="detail-value">{{ timestamp() }}</span>
                                </div>
                                <div class="detail-item">
                                    <span class="detail-label">Date:</span>
                                    <span class="detail-value">
                                        {{ timestamp() | date: 'full' }}
                                    </span>
                                </div>
                                <div class="detail-item">
                                    <span class="detail-label">Type:</span>
                                    <span class="detail-value code-badge">number</span>
                                </div>
                            </div>
                        </div>
                    }
                </div>
                <app-code [code]="code.unixTimestampAdapter" />
            </section>

            <section class="demo-section">
                <h3>🧵 ISO 8601 Strings</h3>
                <p class="hint">
                    The values are the strings of a backend, as .NET writes them, and the picker
                    gives strings back. A changed value keeps the form of its string. One form mixes
                    a Date, numbers and strings.
                </p>
                <div class="info-box">
                    <strong>Time zone:</strong>
                    a moment, a string with an offset, is shown on the clock of the time zone of the
                    options, the one of the browser by default. An offset is not a time zone: give
                    the one of the place, a restaurant as an example, to show its time to a user
                    anywhere. A date and a time have no time zone.
                </div>
                <div class="input-group">
                    <label for="iso-zone">Time zone of the clock:</label>
                    <select id="iso-zone" [formControl]="timeZoneControl">
                        <option value="">The browser's one</option>
                        <option value="America/New_York">America/New_York</option>
                        <option value="Europe/London">Europe/London</option>
                        <option value="Asia/Tokyo">Asia/Tokyo</option>
                    </select>
                </div>
                <div class="input-group" [ngxIsoStringAdapter]="{ timeZone: timeZone() }">
                    <label for="iso-moment">A moment (DateTimeOffset):</label>
                    <input
                        id="iso-moment"
                        [formControl]="momentControl"
                        [ngxDateTime]="dtMoment"
                        [ngxDateTimeTrigger]="dtMoment"
                    />
                    <ngx-date-time #dtMoment />
                    <span class="detail-value">
                        Value:
                        <code>{{ moment() ?? 'null' }}</code>
                    </span>
                </div>
                <div class="input-group" [ngxIsoStringAdapter]="{ kind: 'date' }">
                    <label for="iso-date">A date (DateOnly):</label>
                    <input
                        id="iso-date"
                        [formControl]="dateOnlyControl"
                        [ngxDateTime]="dtDate"
                        [ngxDateTimeTrigger]="dtDate"
                    />
                    <ngx-date-time #dtDate pickerType="date" />
                    <span class="detail-value">
                        Value:
                        <code>{{ dateOnly() ?? 'null' }}</code>
                    </span>
                </div>
                <div class="input-group" [ngxIsoStringAdapter]="{ kind: 'time' }">
                    <label for="iso-time">A time (TimeOnly):</label>
                    <input
                        id="iso-time"
                        [formControl]="timeOnlyControl"
                        [ngxDateTime]="dtTime"
                        [ngxDateTimeTrigger]="dtTime"
                    />
                    <ngx-date-time #dtTime pickerType="time" />
                    <span class="detail-value">
                        Value:
                        <code>{{ timeOnly() ?? 'null' }}</code>
                    </span>
                </div>
                <app-code [code]="code.isoStrings" />
            </section>

            <section class="demo-section">
                <h3>🎨 Custom Date Formats</h3>
                <p class="hint">
                    Change only the formats you need, the others stay the default ones of the
                    adapter
                </p>
                <div class="info-box">
                    <strong>Custom Format Configuration:</strong>
                    <app-code [code]="code.customFormats" />
                    <p>
                        The native, the Unix timestamp and the ISO string adapters write the texts
                        with Intl and share the formats:
                        <code>NgxIntlFormats</code>
                        , the defaults are
                        <code>NGX_INTL_FORMATS</code>
                        . An adapter of another package gives its own. The pickers of an adapter
                        directive keep these formats.
                    </p>
                </div>
                <p class="hint">
                    The ngxFormats directive changes the formats of the pickers inside its element
                    and keeps the adapter. The formats may change.
                </p>
                <div class="input-group">
                    <label for="month-style">The month of the format:</label>
                    <select id="month-style" [formControl]="monthStyleControl">
                        <option value="numeric">numeric</option>
                        <option value="short">short</option>
                        <option value="long">long</option>
                    </select>
                </div>
                <div
                    class="input-group"
                    [ngxFormats]="{
                        datePickerInput: { year: 'numeric', month: monthStyle(), day: 'numeric' },
                    }"
                >
                    <label for="formatted-date">A Date in the format of the element:</label>
                    <input
                        id="formatted-date"
                        [formControl]="formattedDateControl"
                        [ngxDateTime]="dtFormatted"
                        [ngxDateTimeTrigger]="dtFormatted"
                    />
                    <ngx-date-time #dtFormatted pickerType="date" />
                </div>
                <app-code [code]="code.ngxFormats" />
            </section>

            <section class="demo-section">
                <h3>⚖️ Adapter Comparison</h3>
                <div class="demo-table-scroll">
                    <table class="demo-table">
                        <thead>
                            <tr>
                                <th scope="col">Feature</th>
                                <th scope="col">Native Date</th>
                                <th scope="col">Unix Timestamp</th>
                                <th scope="col">ISO 8601 String</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <th scope="row">Data Type</th>
                                <td>JavaScript Date object</td>
                                <td>Number (milliseconds)</td>
                                <td>String</td>
                            </tr>
                            <tr>
                                <th scope="row">Provider</th>
                                <td><code>provideNgxNativeDateAdapter()</code></td>
                                <td><code>provideNgxUnixTimestampAdapter()</code></td>
                                <td><code>provideNgxIsoStringAdapter()</code></td>
                            </tr>
                            <tr>
                                <th scope="row">Best For</th>
                                <td>General use, UI display</td>
                                <td>APIs, databases, storage</td>
                                <td>The strings of a backend</td>
                            </tr>
                            <tr>
                                <th scope="row">Time Zone</th>
                                <td>The one of the browser</td>
                                <td>The one of the browser</td>
                                <td>The one of the browser or of the options</td>
                            </tr>
                            <tr>
                                <th scope="row">Value, min, max, startAt</th>
                                <td>Date or ISO 8601 string</td>
                                <td>Number</td>
                                <td>String</td>
                            </tr>
                            <tr>
                                <th scope="row">JSON Serialization</th>
                                <td>ISO string</td>
                                <td>Number</td>
                                <td>String</td>
                            </tr>
                            <tr>
                                <th scope="row">Custom Formats</th>
                                <td>✅ Full support</td>
                                <td>✅ Full support</td>
                                <td>✅ Full support</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            <section class="demo-section">
                <h3>📖 Format Option Reference</h3>
                <p class="hint">
                    A format of the pre-made adapters is an
                    <code>Intl.DateTimeFormatOptions</code>
                    object: the locale puts its parts in order and gives the separators
                </p>
                <div class="info-box">
                    <strong>Typed text:</strong>
                    the input reads the text in the same format it shows. The year of the format
                    sets the years it takes:
                    <code>'numeric'</code>
                    takes 1000–9999,
                    <code>'2-digit'</code>
                    the 49 years before the current one and the 50 after it, a format without a year
                    takes any.
                    <code>min</code>
                    and
                    <code>max</code>
                    only narrow them.
                </div>
                <div class="token-grid">
                    <div class="token-category">
                        <h4>Date Options</h4>
                        <div class="token-list">
                            <div class="token-item">
                                <code>year: 'numeric' | '2-digit'</code>
                                <span>2026 or 26</span>
                            </div>
                            <div class="token-item">
                                <code>month: 'numeric' | '2-digit'</code>
                                <span>2 or 02</span>
                            </div>
                            <div class="token-item">
                                <code>month: 'short' | 'long'</code>
                                <span>Feb or February</span>
                            </div>
                            <div class="token-item">
                                <code>day: 'numeric' | '2-digit'</code>
                                <span>3 or 03</span>
                            </div>
                            <div class="token-item">
                                <code>weekday: 'short' | 'long'</code>
                                <span>Mon or Monday</span>
                            </div>
                        </div>
                    </div>
                    <div class="token-category">
                        <h4>Time Options</h4>
                        <div class="token-list">
                            <div class="token-item">
                                <code>hour: 'numeric' | '2-digit'</code>
                                <span>9 or 09</span>
                            </div>
                            <div class="token-item">
                                <code>minute: 'numeric' | '2-digit'</code>
                                <span>5 or 05</span>
                            </div>
                            <div class="token-item">
                                <code>second: 'numeric' | '2-digit'</code>
                                <span>7 or 07</span>
                            </div>
                            <div class="token-item">
                                <code>hour12: true | false</code>
                                <span>12-hour or 24-hour clock</span>
                            </div>
                            <div class="token-item">
                                <code>hourCycle: 'h23' | 'h12'</code>
                                <span>The clock, when the locale default does not fit</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section class="demo-section">
                <h3>💡 Configuration Examples</h3>

                <div class="config-example">
                    <h4>Example 1: Two-digit day and month</h4>
                    <app-code [code]="code.twoDigitFormats" />
                </div>

                <div class="config-example">
                    <h4>Example 2: 12-hour time with seconds</h4>
                    <app-code [code]="code.secondsFormat" />
                </div>

                <div class="config-example">
                    <h4>Example 3: Long month names in the calendar header</h4>
                    <app-code [code]="code.longMonthFormat" />
                </div>

                <div class="config-example">
                    <h4>Example 4: Month and year pickers (yearOnly, multiYearOnly)</h4>
                    <app-code [code]="code.monthAndYearFormats" />
                </div>
            </section>

            <section class="demo-section">
                <h3>🧩 Another Date Library</h3>
                <p class="hint">
                    For Luxon, Day.js, Temporal or another library, write an adapter. The picker
                    works with the date and time on the clock and counts with them itself, the
                    adapter only converts the dates of the library.
                </p>
                <app-code [code]="code.intlLuxonAdapter" />
                <h4>With the formats and the names of the library</h4>
                <p class="hint">
                    An adapter with its own formats extends
                    <code>DateTimeAdapter</code>
                    and writes the texts and the names too: a format here is the tokens of Luxon.
                    <code>provideNgxAdapter(adapter, formats)</code>
                    takes its formats, and
                    <code>ngxFormats</code>
                    changes them as for the adapters of the library.
                </p>
                <app-code [code]="code.luxonAdapter" />
                <app-code [code]="code.luxonAdapterProviders" />
            </section>
        </div>
    `,
    styles: `
        :host {
            --demo-width: 1200px;
            --demo-accent: #00bcd4;
        }

        h4 {
            color: #555;
            font-size: 1.1rem;
            margin-top: 1rem;
            margin-bottom: 0.75rem;
        }

        .info-box {
            background: #e1f5fe;
            padding: 1rem;
            border-radius: 4px;
            margin-bottom: 1rem;
            border-left: 4px solid #0288d1;
        }

        .info-box strong {
            color: #01579b;
            display: block;
            margin-bottom: 0.5rem;
        }

        .info-box code {
            font-family: 'Courier New', monospace;
            font-size: 0.85rem;
            line-height: 1.6;
        }

        code {
            background: #e3f2fd;
            padding: 0.2rem 0.4rem;
            border-radius: 3px;
            color: #0277bd;
            font-family: 'Courier New', monospace;
            font-size: 0.9rem;
        }

        .input-group {
            margin-bottom: 1rem;
        }

        .result-card {
            background: white;
            padding: 1.25rem;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
            margin-top: 1rem;
        }

        .result-card h4,
        .token-category h4 {
            margin: 0 0 1rem 0;
            color: #00bcd4;
            font-size: 1rem;
            padding-bottom: 0.5rem;
            border-bottom: 2px solid #00bcd4;
        }

        .detail-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
            gap: 1rem;
        }

        .detail-item {
            display: flex;
            flex-direction: column;
            gap: 0.25rem;
        }

        .detail-label {
            font-size: 0.85rem;
            font-weight: 600;
            color: #666;
            text-transform: uppercase;
        }

        .detail-value {
            color: #333;
            word-break: break-all;
        }

        .code-badge {
            display: inline-block;
            background: #00bcd4;
            color: white;
            padding: 0.25rem 0.5rem;
            border-radius: 4px;
            font-size: 0.85rem;
            font-weight: 600;
        }

        .token-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
            gap: 1.5rem;
        }

        .token-category {
            background: white;
            padding: 1.25rem;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .token-list {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
        }

        .token-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 0.5rem;
            background: #f5f5f5;
            border-radius: 4px;
        }

        .token-item code {
            background: #00bcd4;
            color: white;
            font-weight: 600;
            padding: 0.25rem 0.5rem;
        }

        .token-item span {
            color: #666;
            font-size: 0.9rem;
        }

        .config-example {
            background: white;
            padding: 1.25rem;
            border-radius: 8px;
            margin-bottom: 1.5rem;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .config-example h4 {
            margin: 0 0 0.75rem 0;
            color: #00bcd4;
            font-size: 1rem;
        }
    `,
})
export class Adapters {
    protected readonly code = CODE;

    protected readonly nativeDateControl = new FormControl<Date | null>(null);
    protected readonly nativeDate = controlValue(this.nativeDateControl);
    protected readonly timestampControl = new FormControl<number | null>(null);
    protected readonly timestamp = controlValue(this.timestampControl);
    /** The time zone of the clock of the ISO strings, the one of the browser when it is empty */
    protected readonly timeZoneControl = new FormControl('', { nonNullable: true });
    protected readonly timeZone = controlValue(this.timeZoneControl);
    protected readonly momentControl = new FormControl<string | null>(
        '2026-12-09T09:36:33.9817231-05:00',
    );
    protected readonly moment = controlValue(this.momentControl);
    protected readonly dateOnlyControl = new FormControl<string | null>('2026-12-09');
    protected readonly dateOnly = controlValue(this.dateOnlyControl);
    protected readonly timeOnlyControl = new FormControl<string | null>('09:36:33.9823079');
    protected readonly timeOnly = controlValue(this.timeOnlyControl);
    protected readonly monthStyleControl = new FormControl<'numeric' | 'short' | 'long'>('long', {
        nonNullable: true,
    });
    protected readonly monthStyle = controlValue(this.monthStyleControl);
    protected readonly formattedDateControl = new FormControl<Date | null>(new Date());
}
