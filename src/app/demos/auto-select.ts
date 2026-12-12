import { DatePipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
    NgxDateTime,
    NgxDateTimeInput,
    NgxDateTimeTrigger,
} from '../../../projects/picker/src/public-api';
import { Code, html } from '../code';
import { controlValue } from '../control-value';

const CODE = {
    calendarOnly: html`
        <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="date" />
        <ngx-date-time #picker pickerType="date" pickerMode="popup" />
    `,
    withTimer: html`
        <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="dateTime" />
        <ngx-date-time #picker pickerType="dateTime" pickerMode="popup" />
    `,
    range: html`
        <input
            [ngxDateTime]="picker"
            [ngxDateTimeTrigger]="picker"
            selectMode="range"
            [formControl]="range"
        />
        <ngx-date-time #picker pickerType="date" pickerMode="popup" />
    `,
    dialog: html`
        <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="date" />
        <!-- Dialog always needs Set -->
        <ngx-date-time #picker pickerType="date" pickerMode="dialog" />
    `,
};

@Component({
    selector: 'app-auto-select',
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
            <h2 class="demo-title">⚡ Auto-Select Behavior</h2>
            <p class="demo-description">
                A calendar popup closes on its own once the date is selected, without the Set
                button.
            </p>

            <section class="demo-section">
                <h3>⚡ Auto-Select in Popup (Calendar Only)</h3>
                <p class="hint">
                    When using
                    <code>pickerType="date"</code>
                    with
                    <code>pickerMode="popup"</code>
                    , the picker automatically closes after selecting a date - no Set button needed!
                </p>
                <div class="input-group">
                    <label for="auto-popup">Click to select date (auto-closes):</label>
                    <input
                        id="auto-popup"
                        [formControl]="autoPopupDateControl"
                        [ngxDateTime]="dt1"
                        [ngxDateTimeTrigger]="dt1"
                        placeholder="Select date"
                    />
                    <ngx-date-time #dt1 pickerType="date" pickerMode="popup" />
                    @if (autoPopupDate()) {
                        <div class="selected-value">
                            ✅ Auto-selected:
                            <strong>{{ autoPopupDate() | date: 'fullDate' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.calendarOnly" />
            </section>

            <section class="demo-section">
                <h3>🕐 With Time Picker (Requires Set)</h3>
                <p class="hint">
                    When using
                    <code>pickerType="dateTime"</code>
                    , you click Set because you need to select both date and time.
                </p>
                <div class="input-group">
                    <label for="with-time">Date & Time picker (requires Set):</label>
                    <input
                        id="with-time"
                        [formControl]="withTimeDateControl"
                        [ngxDateTime]="dt2"
                        [ngxDateTimeTrigger]="dt2"
                        placeholder="Select date & time"
                    />
                    <ngx-date-time #dt2 pickerType="dateTime" pickerMode="popup" />
                    @if (withTimeDate()) {
                        <div class="selected-value">
                            Selected:
                            <strong>{{ withTimeDate() | date: 'medium' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.withTimer" />
            </section>

            <section class="demo-section">
                <h3>📅 Auto-Select Range</h3>
                <p class="hint">
                    Range pickers also auto-close after selecting BOTH start and end dates when in
                    popup mode with calendar-only.
                </p>
                <div class="input-group">
                    <label for="auto-range">
                        Select date range (auto-closes after both dates):
                    </label>
                    <input
                        id="auto-range"
                        [formControl]="autoRangeDateControl"
                        selectMode="range"
                        [ngxDateTime]="dt3"
                        [ngxDateTimeTrigger]="dt3"
                        placeholder="Select range"
                    />
                    <ngx-date-time #dt3 pickerType="date" pickerMode="popup" />
                    @if (autoRangeDate()[0] && autoRangeDate()[1]) {
                        <div class="selected-value">
                            ✅ From:
                            <strong>{{ autoRangeDate()[0] | date: 'shortDate' }}</strong>
                            to
                            <strong>{{ autoRangeDate()[1] | date: 'shortDate' }}</strong>
                        </div>
                    } @else if (autoRangeDate()[0]) {
                        <div class="pending-value">
                            ⏳ Start:
                            <strong>{{ autoRangeDate()[0] | date: 'shortDate' }}</strong>
                            - Select end date...
                        </div>
                    }
                </div>
                <app-code [code]="code.range" />
            </section>

            <section class="demo-section">
                <h3>💬 Dialog Mode (Always Requires Set)</h3>
                <p class="hint">The dialog always waits for Set, even with the calendar only.</p>
                <div class="input-group">
                    <label for="dialog-mode">Dialog mode (requires Set):</label>
                    <input
                        id="dialog-mode"
                        [formControl]="dialogDateControl"
                        [ngxDateTime]="dt4"
                        [ngxDateTimeTrigger]="dt4"
                        placeholder="Select date"
                    />
                    <ngx-date-time #dt4 pickerType="date" pickerMode="dialog" />
                    @if (dialogDate()) {
                        <div class="selected-value">
                            Selected:
                            <strong>{{ dialogDate() | date: 'fullDate' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.dialog" />
            </section>

            <section class="demo-section">
                <h3>📊 Auto-Select Behavior Summary</h3>
                <div class="demo-table-scroll">
                    <table class="demo-table">
                        <thead>
                            <tr>
                                <th scope="col">Mode</th>
                                <th scope="col">Picker Type</th>
                                <th scope="col">Auto-Select?</th>
                                <th scope="col">Notes</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr class="success">
                                <th scope="row">Popup</th>
                                <td>date</td>
                                <td>✅ Yes</td>
                                <td>Closes after date selection</td>
                            </tr>
                            <tr>
                                <th scope="row">Popup</th>
                                <td>dateTime / time</td>
                                <td>❌ No</td>
                                <td>Needs Set to confirm the time</td>
                            </tr>
                            <tr>
                                <th scope="row">Dialog</th>
                                <td>any</td>
                                <td>❌ No</td>
                                <td>Always needs Set</td>
                            </tr>
                            <tr class="success">
                                <th scope="row">Inline</th>
                                <td>any</td>
                                <td>✅ Yes</td>
                                <td>Always instant selection</td>
                            </tr>
                            <tr class="success">
                                <th scope="row">Popup Range</th>
                                <td>date</td>
                                <td>✅ Yes</td>
                                <td>After selecting both dates</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    `,
    styles: `
        :host {
            --demo-width: 1000px;
            --demo-accent: #4caf50;
            --demo-tint: #e8f5e9;
            --demo-ink: #1b5e20;
        }

        .hint {
            line-height: 1.5;
        }

        .hint code {
            background: #e8f5e9;
            padding: 0.2rem 0.4rem;
            border-radius: 3px;
            font-family: 'Courier New', monospace;
            color: #2e7d32;
            font-size: 0.85rem;
        }

        .selected-value {
            margin-top: 0.5rem;
        }

        .pending-value {
            margin-top: 0.5rem;
            padding: 0.75rem;
            background: #fff3e0;
            border-radius: 4px;
            font-size: 0.9rem;
            color: #e65100;
        }

        /* Over the stripes of the table */
        .demo-table tbody tr.success {
            background: #e8f5e9;
        }
    `,
})
export class AutoSelect {
    protected readonly code = CODE;

    protected readonly autoPopupDateControl = new FormControl<Date | null>(null);
    protected readonly autoPopupDate = controlValue(this.autoPopupDateControl);
    protected readonly withTimeDateControl = new FormControl<Date | null>(null);
    protected readonly withTimeDate = controlValue(this.withTimeDateControl);
    protected readonly autoRangeDateControl = new FormControl<(Date | null)[]>([], {
        nonNullable: true,
    });
    protected readonly autoRangeDate = controlValue(this.autoRangeDateControl);
    protected readonly dialogDateControl = new FormControl<Date | null>(null);
    protected readonly dialogDate = controlValue(this.dialogDateControl);
}
