import { DatePipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgxDateTimeInline, NgxHourInput } from '../../../projects/picker/src/public-api';
import { Code, html, ts } from '../code';
import { controlValue } from '../control-value';

const CODE = {
    inlineDatePicker: html`
        <ngx-date-time-inline pickerType="date" [formControl]="date" />
    `,
    inlineDatetimePicker: html`
        <ngx-date-time-inline pickerType="dateTime" showSecondsTimer [formControl]="dateTime" />
    `,
    inlineRangePicker: html`
        <ngx-date-time-inline selectMode="range" pickerType="dateTime" [formControl]="range" />
    `,
    inlineTimePicker: html`
        <ngx-date-time-inline pickerType="time" hour12Timer showSecondsTimer [formControl]="time" />
    `,
    hourInput: [
        html`
            <ngx-hour-input
                [formControl]="hour"
                [hour12Timer]="false"
                [step]="2"
                [min]="8"
                [max]="20"
            />
        `,
        ts`hour = new FormControl(14);`,
    ],
};

@Component({
    selector: 'app-inline-picker',
    imports: [Code, ReactiveFormsModule, DatePipe, NgxDateTimeInline, NgxHourInput],
    template: `
        <div class="demo-container">
            <h2 class="demo-title">📌 Inline Picker</h2>
            <p class="demo-description">
                Always-visible pickers embedded directly in your page, and an hour input without a
                picker.
            </p>

            <section class="demo-section">
                <h3 id="inline-date-title">📅 Inline Date Picker</h3>
                <div class="picker-layout">
                    <div class="picker-wrapper" role="group" aria-labelledby="inline-date-title">
                        <ngx-date-time-inline [formControl]="singleDateControl" pickerType="date" />
                    </div>
                    <div class="result-panel">
                        <h4>Selected Date</h4>
                        @if (singleDate()) {
                            <div class="date-display">
                                <div class="date-large">{{ singleDate() | date: 'd' }}</div>
                                <div class="date-month">{{ singleDate() | date: 'MMMM yyyy' }}</div>
                                <div class="date-full">{{ singleDate() | date: 'fullDate' }}</div>
                            </div>
                        } @else {
                            <p class="no-selection">No date selected</p>
                        }
                    </div>
                </div>
                <app-code [code]="code.inlineDatePicker" />
            </section>

            <section class="demo-section">
                <h3 id="inline-date-time-title">🕐 Inline DateTime Picker</h3>
                <div class="picker-layout">
                    <div
                        class="picker-wrapper"
                        role="group"
                        aria-labelledby="inline-date-time-title"
                    >
                        <ngx-date-time-inline
                            [formControl]="dateTimeControl"
                            pickerType="dateTime"
                            showSecondsTimer
                        />
                    </div>
                    <div class="result-panel">
                        <h4>Selected DateTime</h4>
                        @if (dateTime()) {
                            <div class="date-display">
                                <div class="datetime-info">
                                    <span class="label">Date:</span>
                                    <span class="value">{{ dateTime() | date: 'fullDate' }}</span>
                                </div>
                                <div class="datetime-info">
                                    <span class="label">Time:</span>
                                    <span class="value">{{ dateTime() | date: 'longTime' }}</span>
                                </div>
                                <div class="datetime-info full">
                                    <span class="label">Full:</span>
                                    <span class="value">{{ dateTime() | date: 'full' }}</span>
                                </div>
                            </div>
                        } @else {
                            <p class="no-selection">No datetime selected</p>
                        }
                    </div>
                </div>
                <app-code [code]="code.inlineDatetimePicker" />
            </section>

            <section class="demo-section">
                <h3 id="inline-range-title">📊 Inline Range Picker</h3>
                <div class="picker-layout">
                    <div class="picker-wrapper" role="group" aria-labelledby="inline-range-title">
                        <ngx-date-time-inline
                            [formControl]="dateRangeControl"
                            selectMode="range"
                            pickerType="dateTime"
                        />
                    </div>
                    <div class="result-panel">
                        <h4>Selected Range</h4>
                        @let from = dateRange()[0];
                        @let to = dateRange()[1];
                        @if (from && to) {
                            <div class="range-display">
                                <div class="range-item start">
                                    <div class="range-label">Start</div>
                                    <div class="range-date">{{ from | date: 'medium' }}</div>
                                </div>
                                <div class="range-separator">→</div>
                                <div class="range-item end">
                                    <div class="range-label">End</div>
                                    <div class="range-date">{{ to | date: 'medium' }}</div>
                                </div>
                                <div class="range-duration">
                                    <strong>Duration:</strong>
                                    {{ calculateDuration(from, to) }}
                                </div>
                            </div>
                        } @else {
                            <p class="no-selection">No range selected</p>
                        }
                    </div>
                </div>
                <app-code [code]="code.inlineRangePicker" />
            </section>

            <section class="demo-section">
                <h3 id="inline-time-title">⏰ Inline Time Picker</h3>
                <div class="picker-layout">
                    <div class="picker-wrapper" role="group" aria-labelledby="inline-time-title">
                        <ngx-date-time-inline
                            [formControl]="timeOnlyControl"
                            pickerType="time"
                            hour12Timer
                            showSecondsTimer
                        />
                    </div>
                    <div class="result-panel">
                        <h4>Selected Time</h4>
                        @if (timeOnly()) {
                            <div class="time-display">
                                <div class="time-large">{{ timeOnly() | date: 'shortTime' }}</div>
                                <div class="time-full">{{ timeOnly() | date: 'longTime' }}</div>
                                <div class="time-24h">
                                    24-hour format: {{ timeOnly() | date: 'HH:mm:ss' }}
                                </div>
                            </div>
                        } @else {
                            <p class="no-selection">No time selected</p>
                        }
                    </div>
                </div>
                <app-code [code]="code.inlineTimePicker" />
            </section>

            <section class="demo-section">
                <h3 id="hour-input-title">🕓 Hour Input</h3>
                <div class="picker-layout">
                    <div class="picker-wrapper" role="group" aria-labelledby="hour-input-title">
                        <ngx-hour-input
                            [formControl]="hourControl"
                            [hour12Timer]="false"
                            [step]="2"
                            [min]="8"
                            [max]="20"
                        />
                    </div>
                    <div class="result-panel">
                        <h4>Selected Hour</h4>
                        <div class="time-display">
                            <div class="time-large">{{ hour() }}</div>
                            <div class="time-full">An hour from 0 to 23, a number</div>
                            <div class="time-24h">
                                The 24-hour clock, the arrows step by 2 hours from 8 to 20 and back
                            </div>
                        </div>
                    </div>
                </div>
                <app-code [code]="code.hourInput" />
            </section>
        </div>
    `,
    styles: `
        :host {
            --demo-width: 1200px;
            --demo-accent: #ff9800;
        }

        .demo-section {
            margin-bottom: 3rem;
        }

        .demo-section h3 {
            margin-bottom: 1.5rem;
        }

        .picker-layout {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 2rem;
            align-items: start;
        }

        @media (max-width: 768px) {
            .picker-layout {
                grid-template-columns: 1fr;
            }
        }

        .picker-wrapper {
            background: white;
            padding: 1rem;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        /* A phone: the picker is 18.5em wide */
        @media (max-width: 480px) {
            .picker-wrapper {
                padding: 0.25rem;
                overflow-x: auto;
            }
        }

        .result-panel {
            background: white;
            padding: 1.5rem;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
            min-height: 200px;
        }

        .result-panel h4 {
            margin-top: 0;
            color: #555;
            font-size: 1.1rem;
            margin-bottom: 1rem;
            padding-bottom: 0.5rem;
            border-bottom: 2px solid #ff9800;
        }

        .no-selection {
            color: #999;
            font-style: italic;
            text-align: center;
            padding: 2rem;
        }

        .date-display {
            text-align: center;
        }

        .date-large {
            font-size: 4rem;
            font-weight: bold;
            color: #ff9800;
            line-height: 1;
        }

        .date-month {
            font-size: 1.5rem;
            color: #666;
            margin-bottom: 1rem;
        }

        .date-full {
            font-size: 1rem;
            color: #999;
            padding: 0.5rem;
            background: #fff3e0;
            border-radius: 4px;
        }

        .datetime-info {
            display: flex;
            justify-content: space-between;
            padding: 0.75rem;
            margin-bottom: 0.5rem;
            background: #fff3e0;
            border-radius: 4px;
        }

        .datetime-info.full {
            flex-direction: column;
            gap: 0.5rem;
        }

        .datetime-info .label {
            font-weight: 600;
            color: #e65100;
        }

        .datetime-info .value {
            color: #333;
        }

        .range-display {
            display: flex;
            flex-direction: column;
            gap: 1rem;
        }

        .range-item {
            padding: 1rem;
            border-radius: 4px;
            text-align: center;
        }

        .range-item.start {
            background: #e3f2fd;
        }

        .range-item.end {
            background: #fce4ec;
        }

        .range-label {
            font-size: 0.9rem;
            font-weight: 600;
            text-transform: uppercase;
            color: #666;
            margin-bottom: 0.5rem;
        }

        .range-date {
            font-size: 1.1rem;
            color: #333;
        }

        .range-separator {
            text-align: center;
            font-size: 2rem;
            color: #ff9800;
        }

        .range-duration {
            padding: 1rem;
            background: #fff3e0;
            border-radius: 4px;
            text-align: center;
            color: #e65100;
        }

        .time-display {
            text-align: center;
        }

        .time-large {
            font-size: 3rem;
            font-weight: bold;
            color: #ff9800;
            margin-bottom: 1rem;
        }

        .time-full {
            font-size: 1.2rem;
            color: #666;
            margin-bottom: 0.5rem;
        }

        .time-24h {
            font-size: 1rem;
            color: #999;
            padding: 0.5rem;
            background: #fff3e0;
            border-radius: 4px;
        }
    `,
})
export class InlinePicker {
    protected readonly code = CODE;

    protected readonly singleDateControl = new FormControl<Date | null>(null);
    protected readonly singleDate = controlValue(this.singleDateControl);
    protected readonly dateTimeControl = new FormControl<Date | null>(null);
    protected readonly dateTime = controlValue(this.dateTimeControl);
    protected readonly dateRangeControl = new FormControl<(Date | null)[]>([], {
        nonNullable: true,
    });
    protected readonly dateRange = controlValue(this.dateRangeControl);
    protected readonly timeOnlyControl = new FormControl<Date | null>(null);
    protected readonly timeOnly = controlValue(this.timeOnlyControl);
    protected readonly hourControl = new FormControl(14);
    protected readonly hour = controlValue(this.hourControl);

    protected calculateDuration(start: Date, end: Date): string {
        const diff = Math.abs(end.getTime() - start.getTime());
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

        const parts = [];
        if (days > 0) parts.push(`${days} day${days !== 1 ? 's' : ''}`);
        if (hours > 0) parts.push(`${hours} hour${hours !== 1 ? 's' : ''}`);
        if (minutes > 0) parts.push(`${minutes} minute${minutes !== 1 ? 's' : ''}`);

        return parts.join(', ') || '0 minutes';
    }
}
