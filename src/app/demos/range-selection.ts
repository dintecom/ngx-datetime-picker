import { DatePipe, JsonPipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
    NgxDateTime,
    NgxDateTimeInput,
    NgxDateTimeTrigger,
} from '../../../projects/picker/src/public-api';
import { Code, html, ts } from '../code';
import { controlValue } from '../control-value';

const DAY = 24 * 60 * 60 * 1000;

const CODE = {
    dateRange: [
        html`
            <input
                [ngxDateTime]="picker"
                [ngxDateTimeTrigger]="picker"
                selectMode="range"
                [formControl]="range"
            />
            <ngx-date-time #picker pickerType="date" />
        `,
        ts`readonly range = new FormControl<(Date | null)[]>([], { nonNullable: true }); // [from, to]`,
    ],
    datetimeRange: html`
        <input
            [ngxDateTime]="picker"
            [ngxDateTimeTrigger]="picker"
            selectMode="range"
            [formControl]="range"
        />
        <!-- 'dateTime' is the default -->
        <ngx-date-time #picker pickerType="dateTime" />
    `,
    rangeFromTo: [
        html`
            <!-- Two inputs of one range. The first picker sets the 'from', the 'to' stays -->
            <input
                [ngxDateTime]="fromPicker"
                [ngxDateTimeTrigger]="fromPicker"
                selectMode="rangeFrom"
                [formControl]="range"
            />
            <ngx-date-time #fromPicker pickerType="date" />

            <!-- The second picker sets the 'to', the 'from' stays -->
            <input
                [ngxDateTime]="toPicker"
                [ngxDateTimeTrigger]="toPicker"
                selectMode="rangeTo"
                [formControl]="range"
            />
            <ngx-date-time #toPicker pickerType="date" />
        `,
        ts`readonly range = new FormControl<(Date | null)[]>([], { nonNullable: true }); // [from, to]`,
    ],
    prefilledRange: [
        html`
            <input
                [ngxDateTime]="picker"
                [ngxDateTimeTrigger]="picker"
                selectMode="range"
                [formControl]="range"
            />
            <ngx-date-time #picker pickerType="date" />
        `,
        ts`const DAY = 24 * 60 * 60 * 1000;

// The picker opens at the value
readonly range = new FormControl<(Date | null)[]>(
  [new Date(Date.now() - 6 * DAY), new Date()],
  { nonNullable: true }
);`,
    ],
    startWithoutAnEnd: html`
        <input
            [ngxDateTime]="picker"
            [ngxDateTimeTrigger]="picker"
            selectMode="range"
            [formControl]="range"
        />
        <ngx-date-time #picker pickerMode="dialog" />
    `,
};

@Component({
    selector: 'app-range-selection',
    imports: [
        Code,
        ReactiveFormsModule,
        DatePipe,
        NgxDateTime,
        NgxDateTimeTrigger,
        NgxDateTimeInput,
        JsonPipe,
    ],
    template: `
        <div class="demo-container">
            <h2 class="demo-title">📊 Range Selection</h2>
            <p class="demo-description">Select date ranges for bookings, reports, and more.</p>

            <section class="demo-section">
                <h3>📊 Date Range (From & To)</h3>
                <div class="input-group">
                    <label for="date-range">Select date range:</label>
                    <input
                        id="date-range"
                        [formControl]="dateRangeControl"
                        selectMode="range"
                        [ngxDateTime]="dt1"
                        [ngxDateTimeTrigger]="dt1"
                        placeholder="Choose date range"
                    />
                    <ngx-date-time #dt1 pickerType="date" />
                    @let from = dateRange()[0];
                    @let to = dateRange()[1];
                    @if (from && to) {
                        <div class="selected-value">
                            <div>
                                <strong>From:</strong>
                                {{ from | date: 'fullDate' }}
                            </div>
                            <div>
                                <strong>To:</strong>
                                {{ to | date: 'fullDate' }}
                            </div>
                            <div class="range-info">
                                Duration:
                                <strong>{{ calculateDays(from, to) }} days</strong>
                            </div>
                        </div>
                    }
                </div>
                <app-code [code]="code.dateRange" />
            </section>

            <section class="demo-section">
                <h3>⏱️ DateTime Range</h3>
                <div class="input-group">
                    <label for="datetime-range">Select datetime range:</label>
                    <input
                        id="datetime-range"
                        [formControl]="dateTimeRangeControl"
                        selectMode="range"
                        [ngxDateTime]="dt2"
                        [ngxDateTimeTrigger]="dt2"
                        placeholder="Choose datetime range"
                    />
                    <ngx-date-time #dt2 pickerType="dateTime" />
                    @if (dateTimeRange()[0] && dateTimeRange()[1]) {
                        <div class="selected-value">
                            <div>
                                <strong>Start:</strong>
                                {{ dateTimeRange()[0] | date: 'medium' }}
                            </div>
                            <div>
                                <strong>End:</strong>
                                {{ dateTimeRange()[1] | date: 'medium' }}
                            </div>
                        </div>
                    }
                </div>
                <app-code [code]="code.datetimeRange" />
            </section>

            <section class="demo-section">
                <h3>↔️ Range From and To (Two Inputs)</h3>
                <p class="hint">
                    The start and the end of one range in two inputs: each picker shows the whole
                    range and sets its own end
                </p>
                <div class="range-inputs">
                    <div class="input-group">
                        <label for="range-from">Start date:</label>
                        <input
                            id="range-from"
                            [formControl]="rangeFromToControl"
                            selectMode="rangeFrom"
                            [ngxDateTime]="dt3"
                            [ngxDateTimeTrigger]="dt3"
                            placeholder="Choose start date"
                        />
                        <ngx-date-time #dt3 pickerType="date" />
                    </div>
                    <div class="input-group">
                        <label for="range-to">End date:</label>
                        <input
                            id="range-to"
                            [formControl]="rangeFromToControl"
                            selectMode="rangeTo"
                            [ngxDateTime]="dt4"
                            [ngxDateTimeTrigger]="dt4"
                            placeholder="Choose end date"
                        />
                        <ngx-date-time #dt4 pickerType="date" />
                    </div>
                </div>
                @let start = rangeFromTo()[0];
                @let end = rangeFromTo()[1];
                @if (start || end) {
                    <div class="selected-value">
                        <div>
                            <strong>From:</strong>
                            {{ start ? (start | date: 'fullDate') : '—' }}
                        </div>
                        <div>
                            <strong>To:</strong>
                            {{ end ? (end | date: 'fullDate') : '—' }}
                        </div>
                        @if (start && end) {
                            <div class="range-info">
                                Duration:
                                <strong>{{ calculateDays(start, end) }} days</strong>
                            </div>
                        }
                    </div>
                }
                <app-code [code]="code.rangeFromTo" />
            </section>

            <section class="demo-section">
                <h3>✨ Pre-filled Range</h3>
                <p class="hint">Range is pre-filled with the last 7 days, today included</p>
                <div class="input-group">
                    <label for="prefilled-range">Pre-filled date range:</label>
                    <input
                        id="prefilled-range"
                        [formControl]="prefilledRangeControl"
                        selectMode="range"
                        [ngxDateTime]="dt5"
                        [ngxDateTimeTrigger]="dt5"
                        placeholder="Pre-filled range"
                    />
                    <ngx-date-time #dt5 pickerType="date" />
                    @if (prefilledRange()[0] && prefilledRange()[1]) {
                        <div class="selected-value">
                            <div>
                                <strong>From:</strong>
                                {{ prefilledRange()[0] | date: 'shortDate' }}
                            </div>
                            <div>
                                <strong>To:</strong>
                                {{ prefilledRange()[1] | date: 'shortDate' }}
                            </div>
                        </div>
                    }
                </div>
                <app-code [code]="code.prefilledRange" />
            </section>

            <section class="demo-section">
                <h3>⏳ Start Without an End</h3>
                <p class="hint">
                    Select only a start date and confirm: the end of the range stays null until it
                    is selected.
                </p>
                <div class="input-group">
                    <label for="start-only-range">Select a start, an end is optional:</label>
                    <input
                        id="start-only-range"
                        [formControl]="startOnlyRangeControl"
                        selectMode="range"
                        [ngxDateTime]="dt6"
                        [ngxDateTimeTrigger]="dt6"
                        placeholder="Select range"
                    />
                    <ngx-date-time #dt6 pickerMode="dialog" />
                    <div class="selected-value">
                        <div>
                            <strong>Value:</strong>
                            {{ startOnlyRange() | json }}
                        </div>
                        @if (startOnlyRange()[0]) {
                            <div>
                                <strong>Start:</strong>
                                {{ startOnlyRange()[0] | date: 'medium' }}
                            </div>
                        }
                        @if (startOnlyRange()[1]) {
                            <div>
                                <strong>End:</strong>
                                {{ startOnlyRange()[1] | date: 'medium' }}
                            </div>
                        } @else if (startOnlyRange()[0]) {
                            <div>
                                <strong>End:</strong>
                                null
                            </div>
                        }
                    </div>
                </div>
                <app-code [code]="code.startWithoutAnEnd" />
            </section>
        </div>
    `,
    styles: `
        :host {
            --demo-accent: #4caf50;
            --demo-tint: #e8f5e9;
            --demo-ink: #1b5e20;
        }

        .selected-value {
            margin-top: 0.5rem;
        }

        .selected-value > div {
            margin-bottom: 0.25rem;
        }

        .selected-value > div:last-child {
            margin-bottom: 0;
        }

        .selected-value strong {
            color: #2e7d32;
        }

        /* The start and the end side by side, one under the other on a narrow screen */
        .range-inputs {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
            gap: 1rem;
        }

        .range-info {
            margin-top: 0.5rem;
            padding-top: 0.5rem;
            border-top: 1px solid #c8e6c9;
        }
    `,
})
export class RangeSelection {
    protected readonly code = CODE;

    protected readonly dateRangeControl = new FormControl<(Date | null)[]>([], {
        nonNullable: true,
    });
    protected readonly dateRange = controlValue(this.dateRangeControl);
    protected readonly dateTimeRangeControl = new FormControl<(Date | null)[]>([], {
        nonNullable: true,
    });
    protected readonly dateTimeRange = controlValue(this.dateTimeRangeControl);
    /** One range of the two inputs: the first sets its 'from', the second its 'to' */
    protected readonly rangeFromToControl = new FormControl<(Date | null)[]>([], {
        nonNullable: true,
    });
    protected readonly rangeFromTo = controlValue(this.rangeFromToControl);
    protected readonly startOnlyRangeControl = new FormControl<(Date | null)[]>([], {
        nonNullable: true,
    });
    protected readonly startOnlyRange = controlValue(this.startOnlyRangeControl);
    protected readonly prefilledRangeControl = new FormControl<(Date | null)[]>(
        [new Date(Date.now() - 6 * DAY), new Date()],
        { nonNullable: true },
    );
    protected readonly prefilledRange = controlValue(this.prefilledRangeControl);

    protected calculateDays(from: Date, to: Date): number {
        return Math.ceil(Math.abs(to.getTime() - from.getTime()) / DAY);
    }
}
