import { Dir } from '@angular/cdk/bidi';
import { DatePipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
    NGX_DATE_TIME_LOCALE,
    NgxDateTime,
    NgxDateTimeInline,
    NgxDateTimeInput,
    NgxDateTimeTrigger,
    NgxIntlCalendar,
    provideNgxNativeDateAdapter,
} from '../../../projects/picker/src/public-api';
import { Code, html, ts } from '../code';
import { controlValue } from '../control-value';

/** The calendars of Intl that the select offers, by their ids in Intl */
const CALENDARS = [
    { id: 'persian', name: 'Persian (Solar Hijri)' },
    { id: 'islamic-umalqura', name: 'Islamic (Umm al-Qura)' },
    { id: 'hebrew', name: 'Hebrew' },
    { id: 'chinese', name: 'Chinese' },
    { id: 'japanese', name: 'Japanese' },
    { id: 'buddhist', name: 'Buddhist' },
    { id: 'coptic', name: 'Coptic' },
    { id: 'ethiopic', name: 'Ethiopic' },
    { id: 'indian', name: 'Indian National' },
    { id: 'roc', name: 'Republic of China' },
    { id: 'gregory', name: 'Gregorian' },
];

/** The imports of a component of a locale and a calendar */
const LOCALE_DATE_IMPORTS = [
    ReactiveFormsModule,
    NgxIntlCalendar,
    NgxDateTime,
    NgxDateTimeTrigger,
    NgxDateTimeInput,
];

/** The locale of the pickers of the component: their names and digits. The calendar is the one of the directive */
@Component({
    selector: 'app-persian-date',
    providers: [provideNgxNativeDateAdapter(), { provide: NGX_DATE_TIME_LOCALE, useValue: 'fa' }],
    imports: [...LOCALE_DATE_IMPORTS, Dir],
    template: `
        <div class="input-group" ngxIntlCalendar="persian" dir="rtl" lang="fa">
            <input
                id="calendar-fa"
                [ngxDateTime]="picker"
                [ngxDateTimeTrigger]="picker"
                [formControl]="date"
            />
            <ngx-date-time #picker pickerType="date" />
        </div>
    `,
})
export class PersianDate {
    protected readonly date = new FormControl<Date | null>(new Date());
}

@Component({
    selector: 'app-islamic-date',
    providers: [
        provideNgxNativeDateAdapter(),
        { provide: NGX_DATE_TIME_LOCALE, useValue: 'ar-SA' },
    ],
    imports: [...LOCALE_DATE_IMPORTS, Dir],
    template: `
        <div class="input-group" ngxIntlCalendar="islamic-umalqura" dir="rtl" lang="ar-SA">
            <input
                id="calendar-ar-sa"
                [ngxDateTime]="picker"
                [ngxDateTimeTrigger]="picker"
                [formControl]="date"
            />
            <ngx-date-time #picker pickerType="date" />
        </div>
    `,
})
export class IslamicDate {
    protected readonly date = new FormControl<Date | null>(new Date());
}

@Component({
    selector: 'app-japanese-date',
    providers: [
        provideNgxNativeDateAdapter(),
        { provide: NGX_DATE_TIME_LOCALE, useValue: 'ja-JP' },
    ],
    imports: LOCALE_DATE_IMPORTS,
    template: `
        <div class="input-group" ngxIntlCalendar="japanese" lang="ja-JP">
            <input
                id="calendar-ja"
                [ngxDateTime]="picker"
                [ngxDateTimeTrigger]="picker"
                [formControl]="date"
            />
            <ngx-date-time #picker pickerType="date" />
        </div>
    `,
})
export class JapaneseDate {
    protected readonly date = new FormControl<Date | null>(new Date());
}

const CODE = {
    calendarPerElement: [
        html`
            <select #select (change)="calendar.set(select.value)">
                <option value="persian">Persian (Solar Hijri)</option>
                <option value="hebrew">Hebrew</option>
                <!-- Any calendar of Intl: islamic-umalqura, chinese, japanese, buddhist… -->
            </select>

            <!-- The pickers inside, their popups too, show the calendar. The value stays a Date -->
            <div [ngxIntlCalendar]="calendar()">
                <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="date" />
                <ngx-date-time #picker pickerType="dateTime" />

                <ngx-date-time-inline pickerType="date" [formControl]="day" />
            </div>
        `,
        ts`readonly calendar = signal('persian');
readonly date = new FormControl<Date | null>(new Date());
readonly day = new FormControl<Date | null>(new Date());`,
    ],
    localeAndCalendar: ts`@Component({
  selector: 'app-persian-date',
  // The locale of the pickers of the component: the names and the digits of fa
  providers: [provideNgxNativeDateAdapter(), { provide: NGX_DATE_TIME_LOCALE, useValue: 'fa' }],
  // Dir of @angular/cdk/bidi puts the popup right to left too
  imports: [ReactiveFormsModule, Dir, NgxIntlCalendar, NgxDateTime, NgxDateTimeTrigger, NgxDateTimeInput],
  template: \`
    <div ngxIntlCalendar="persian" dir="rtl" lang="fa">
      <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="date">
      <ngx-date-time #picker pickerType="date" />
    </div>
  \`
})
export class PersianDate {
  readonly date = new FormControl<Date | null>(new Date());
}`,
    applicationWide: [
        ts`// app.config.ts: the pickers of the app show the Persian calendar
export const appConfig: ApplicationConfig = {
  providers: [
    provideNgxNativeDateAdapter(),
    provideNgxIntlCalendar('persian')
  ]
};

// app.routes.ts: a route, or a component, with its own calendar
export const routes: Routes = [
  { path: 'reports', component: Reports, providers: [provideNgxGregorianCalendar()] }
];`,
        html`
            <!-- A part of the page in the Gregorian calendar -->
            <div ngxGregorianCalendar>
                <input
                    [ngxDateTime]="picker"
                    [ngxDateTimeTrigger]="picker"
                    [formControl]="createdAt"
                />
                <ngx-date-time #picker />
            </div>
        `,
    ],
};

@Component({
    selector: 'app-calendars',
    imports: [
        Code,
        ReactiveFormsModule,
        DatePipe,
        NgxDateTime,
        NgxDateTimeTrigger,
        NgxDateTimeInput,
        NgxDateTimeInline,
        NgxIntlCalendar,
        PersianDate,
        IslamicDate,
        JapaneseDate,
    ],
    template: `
        <div class="demo-container boxed-hints">
            <h2 class="demo-title">📆 Calendars</h2>
            <p class="demo-description">
                Show the dates in the Persian, Islamic, Hebrew, Chinese, Japanese and other
                calendars of Intl.
            </p>

            <section class="demo-section">
                <h3>🧭 Calendar per Element</h3>
                <p class="hint">
                    The input, the popup and the inline picker show the calendar, the value stays a
                    Date.
                </p>
                <div class="input-group calendar-select">
                    <label for="calendar-select">Calendar:</label>
                    <select id="calendar-select" #select (change)="calendar.set(select.value)">
                        @for (option of calendars; track option.id) {
                            <option [value]="option.id" [selected]="option.id === calendar()">
                                {{ option.name }}
                            </option>
                        }
                    </select>
                </div>
                <div class="calendar-layout" [ngxIntlCalendar]="calendar()">
                    <div class="input-group">
                        <label for="calendar-date">Date and time:</label>
                        <input
                            id="calendar-date"
                            [formControl]="dateControl"
                            [ngxDateTime]="dtCalendar"
                            [ngxDateTimeTrigger]="dtCalendar"
                            placeholder="Choose date and time"
                        />
                        <ngx-date-time #dtCalendar pickerType="dateTime" />
                        <div class="selected-value">
                            <strong>Value (Date):</strong>
                            {{ (date() | date: 'medium') ?? 'null' }}
                        </div>
                    </div>
                    <div
                        class="picker-wrapper"
                        role="group"
                        aria-label="Inline picker in the calendar"
                    >
                        <ngx-date-time-inline [formControl]="dayControl" pickerType="date" />
                    </div>
                </div>
                <app-code [code]="code.calendarPerElement" />
            </section>

            <section class="demo-section">
                <h3>🌐 Locale and Calendar</h3>
                <p class="hint">
                    The locale gives the names and the digits, the calendar the years, the months
                    and the days. Each card is a component with its locale in its providers and the
                    calendar of the directive in its template.
                </p>
                <div class="cards-grid">
                    <div class="locale-card">
                        <label class="card-label" for="calendar-fa">
                            Persian calendar,
                            <code>fa</code>
                        </label>
                        <app-persian-date />
                    </div>
                    <div class="locale-card">
                        <label class="card-label" for="calendar-ar-sa">
                            Islamic (Umm al-Qura),
                            <code>ar-SA</code>
                        </label>
                        <app-islamic-date />
                    </div>
                    <div class="locale-card">
                        <label class="card-label" for="calendar-ja">
                            Japanese calendar,
                            <code>ja-JP</code>
                        </label>
                        <app-japanese-date />
                    </div>
                </div>
                <app-code [code]="code.localeAndCalendar" />
            </section>

            <section class="demo-section">
                <h3>🏛️ Application-wide Calendar</h3>
                <p class="hint">
                    A provider gives the calendar to the whole app, a route or a component.
                    <code>ngxGregorianCalendar</code>
                    brings a part of the page back to the Gregorian calendar. A calendar of your own
                    extends
                    <code>DateTimeCalendar</code>
                    :
                    <code>provideNgxCalendar(MyCalendar)</code>
                    .
                </p>
                <app-code [code]="code.applicationWide" />
            </section>
        </div>
    `,
    styles: `
        :host {
            --demo-width: 1200px;
            --demo-accent: #009688;
            --demo-tint: #e0f2f1;
            --demo-ink: #00695c;
        }

        code {
            background: #e0f2f1;
            padding: 0.2rem 0.4rem;
            border-radius: 3px;
            color: #00695c;
            font-family: 'Courier New', monospace;
            font-size: 0.9rem;
        }

        .calendar-select {
            max-width: 320px;
            margin-bottom: 1.5rem;
        }

        .calendar-layout {
            display: grid;
            grid-template-columns: 1fr auto;
            gap: 2rem;
            align-items: start;
        }

        .picker-wrapper,
        .locale-card {
            background: white;
            padding: 1rem;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .cards-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
            gap: 1.5rem;
        }

        .card-label {
            display: block;
            margin: 0 0 1rem 0;
            font-weight: 600;
            padding-bottom: 0.5rem;
            border-bottom: 2px solid #009688;
            color: #009688;
            font-size: 1rem;
        }

        @media (max-width: 768px) {
            .calendar-layout {
                grid-template-columns: 1fr;
            }
        }

        /* A phone: the picker is 18.5em wide */
        @media (max-width: 480px) {
            .picker-wrapper {
                padding: 0.25rem;
                overflow-x: auto;
            }
        }
    `,
})
export class Calendars {
    protected readonly code = CODE;
    protected readonly calendars = CALENDARS;

    protected readonly calendar = signal('persian');
    protected readonly dateControl = new FormControl<Date | null>(new Date());
    protected readonly date = controlValue(this.dateControl);
    protected readonly dayControl = new FormControl<Date | null>(new Date());
}
