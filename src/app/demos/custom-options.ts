import { DatePipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
    NgxDateTime,
    NgxDateTimeInput,
    NgxDateTimeTrigger,
} from '../../../projects/picker/src/public-api';
import { Code, html, ts } from '../code';
import { controlValue } from '../control-value';

const CODE = {
    monthPicker: html`
        <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="month" />
        <ngx-date-time #picker pickerType="date" yearOnly />
    `,
    yearPicker: html`
        <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="year" />
        <ngx-date-time #picker pickerType="date" multiYearOnly />
    `,
    multiYearViewGrid: [
        ts`// app.config.ts
import { provideNgxDateTime, provideNgxNativeDateAdapter } from '@dintecom/ngx-datetime-picker';

export const appConfig: ApplicationConfig = {
  providers: [
    provideNgxNativeDateAdapter(),
    provideNgxDateTime({
      multiYear: {
        yearsPerRow: 3,  // 3 years per row
        yearRows: 5      // 5 rows = 15 years total
      }
    })
  ]
};`,
        html`
            <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="date" />
            <ngx-date-time #picker startView="multi-year" />
        `,
    ],
};

@Component({
    selector: 'app-custom-options',
    imports: [
        Code,
        ReactiveFormsModule,
        DatePipe,
        NgxDateTime,
        NgxDateTimeTrigger,
        NgxDateTimeInput,
    ],
    template: `
        <div class="demo-container">
            <h2 class="demo-title">🗓️ Month and Year Pickers</h2>
            <p class="demo-description">
                Pick a month or a year instead of a day, and set the grid of the years.
            </p>

            <section class="demo-section">
                <h3>📆 Month Picker</h3>
                <p class="hint">
                    <code>yearOnly</code>
                    : the calendar shows the year and multi-year views only. The input shows the
                    month (
                    <code>monthPickerInput</code>
                    , e.g. 9/2026) and takes a typed one; the value is the first day of the month.
                </p>
                <div class="input-group">
                    <label for="month-picker">Month:</label>
                    <input
                        id="month-picker"
                        [formControl]="monthControl"
                        [ngxDateTime]="dt1"
                        [ngxDateTimeTrigger]="dt1"
                        placeholder="Select a month"
                    />
                    <ngx-date-time #dt1 pickerType="date" yearOnly />
                    @if (month()) {
                        <div class="selected-value">
                            Value:
                            <strong>{{ month() | date: 'medium' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.monthPicker" />
            </section>

            <section class="demo-section">
                <h3>🗓️ Year Picker</h3>
                <p class="hint">
                    <code>multiYearOnly</code>
                    : the calendar shows the multi-year view only. The input shows the year (
                    <code>yearPickerInput</code>
                    , e.g. 2026) and takes a typed one; the value is January 1 of the year.
                </p>
                <div class="input-group">
                    <label for="year-picker">Year:</label>
                    <input
                        id="year-picker"
                        [formControl]="yearControl"
                        [ngxDateTime]="dt2"
                        [ngxDateTimeTrigger]="dt2"
                        placeholder="Select a year"
                    />
                    <ngx-date-time #dt2 pickerType="date" multiYearOnly />
                    @if (year()) {
                        <div class="selected-value">
                            Value:
                            <strong>{{ year() | date: 'medium' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.yearPicker" />
            </section>

            <section class="demo-section">
                <h3>📅 Multi-Year View Grid</h3>
                <p class="hint">
                    The multi-year view is configured globally via
                    <code>provideNgxDateTime()</code>
                </p>
                <div class="config-display">
                    <h4>Current Configuration (from app.config.ts)</h4>
                    <div class="config-grid">
                        <div class="config-item">
                            <div class="config-label">Years Per Row:</div>
                            <div class="config-value">3</div>
                        </div>
                        <div class="config-item">
                            <div class="config-label">Number of Rows:</div>
                            <div class="config-value">5</div>
                        </div>
                        <div class="config-item total">
                            <div class="config-label">Total Years Displayed:</div>
                            <div class="config-value">15</div>
                        </div>
                    </div>
                </div>
                <div class="input-group">
                    <label for="multiyear">Try the multi-year view:</label>
                    <input
                        id="multiyear"
                        [formControl]="multiYearDateControl"
                        [ngxDateTime]="dt3"
                        [ngxDateTimeTrigger]="dt3"
                        placeholder="Click and select multi-year view"
                    />
                    <ngx-date-time #dt3 startView="multi-year" />
                    @if (multiYearDate()) {
                        <div class="selected-value">
                            Selected:
                            <strong>{{ multiYearDate() | date: 'fullDate' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.multiYearViewGrid" />
            </section>
        </div>
    `,
    styles: `
        :host {
            --demo-width: 900px;
            --demo-accent: #673ab7;
            --demo-tint: #f3e5f5;
            --demo-ink: #4a148c;
        }

        .hint code {
            background: #fff;
            padding: 0.2rem 0.4rem;
            border-radius: 3px;
            font-family: monospace;
            color: #673ab7;
        }

        .config-display {
            margin-bottom: 1.5rem;
            background: white;
            padding: 1.5rem;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .config-display h4 {
            margin-top: 0;
            color: #673ab7;
            font-size: 1.1rem;
            margin-bottom: 1rem;
        }

        .config-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
            gap: 1rem;
        }

        .config-item {
            background: #f3e5f5;
            padding: 1rem;
            border-radius: 4px;
            text-align: center;
        }

        .config-item.total {
            background: #673ab7;
            color: white;
        }

        .config-label {
            font-size: 0.9rem;
            margin-bottom: 0.5rem;
            opacity: 0.9;
        }

        .config-value {
            font-size: 2rem;
            font-weight: bold;
        }
    `,
})
export class CustomOptions {
    protected readonly code = CODE;

    protected readonly monthControl = new FormControl<Date | null>(null);
    protected readonly month = controlValue(this.monthControl);
    protected readonly yearControl = new FormControl<Date | null>(null);
    protected readonly year = controlValue(this.yearControl);
    protected readonly multiYearDateControl = new FormControl<Date | null>(null);
    protected readonly multiYearDate = controlValue(this.multiYearDateControl);
}
