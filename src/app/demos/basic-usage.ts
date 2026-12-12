import { DatePipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
    NgxDateTime,
    NgxDateTimeInput,
    NgxDateTimeTrigger,
    NgxHourInput,
} from '../../../projects/picker/src/public-api';
import { Code, html, ts } from '../code';
import { controlValue } from '../control-value';

const CODE = {
    datePickerOnly: html`
        <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="date" />
        <ngx-date-time #picker pickerType="date" />
    `,
    timePickerOnly: html`
        <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="time" />
        <ngx-date-time #picker pickerType="time" showSecondsTimer />
    `,
    dateTimePicker: html`
        <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="dateTime" />
        <!-- 'dateTime' is the default -->
        <ngx-date-time #picker pickerType="dateTime" />
    `,
    hour24Clock: html`
        <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="time" />
        <ngx-date-time #picker pickerType="time" [hour12Timer]="false" />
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
        ts`readonly hour = new FormControl(14); // an hour from 0 to 23`,
    ],
};

@Component({
    selector: 'app-basic-usage',
    imports: [
        Code,
        ReactiveFormsModule,
        DatePipe,
        NgxDateTime,
        NgxDateTimeTrigger,
        NgxDateTimeInput,
        NgxHourInput,
    ],
    template: `
        <div class="demo-container boxed-hints">
            <h2 class="demo-title">📅 Basic Usage</h2>
            <p class="demo-description">
                Simple examples of date, time, and datetime pickers with default settings.
            </p>

            <section class="demo-section">
                <h3>📅 Date Picker Only</h3>
                <div class="input-group">
                    <label for="date-only">Select a date:</label>
                    <input
                        id="date-only"
                        [formControl]="dateOnlyControl"
                        [ngxDateTime]="dt1"
                        [ngxDateTimeTrigger]="dt1"
                        placeholder="Choose date"
                    />
                    <ngx-date-time #dt1 pickerType="date" />
                    @if (dateOnly()) {
                        <div class="selected-value">
                            Selected:
                            <strong>{{ dateOnly() | date: 'fullDate' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.datePickerOnly" />
            </section>

            <section class="demo-section">
                <h3>⏰ Time Picker Only</h3>
                <div class="input-group">
                    <label for="time-only">Select a time:</label>
                    <input
                        id="time-only"
                        [formControl]="timeOnlyControl"
                        [ngxDateTime]="dt2"
                        [ngxDateTimeTrigger]="dt2"
                        placeholder="Choose time"
                    />
                    <ngx-date-time #dt2 pickerType="time" showSecondsTimer />
                    @if (timeOnly()) {
                        <div class="selected-value">
                            Selected:
                            <strong>{{ timeOnly() | date: 'mediumTime' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.timePickerOnly" />
            </section>

            <section class="demo-section">
                <h3>📆 Date & Time Picker</h3>
                <div class="input-group">
                    <label for="datetime">Select date and time:</label>
                    <input
                        id="datetime"
                        [formControl]="dateTimeControl"
                        [ngxDateTime]="dt3"
                        [ngxDateTimeTrigger]="dt3"
                        placeholder="Choose date and time"
                    />
                    <ngx-date-time #dt3 pickerType="dateTime" />
                    @if (dateTime()) {
                        <div class="selected-value">
                            Selected:
                            <strong>{{ dateTime() | date: 'full' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.dateTimePicker" />
            </section>

            <section class="demo-section">
                <h3>🕐 24-Hour Clock</h3>
                <p class="hint">
                    The timer and the input take the clock of the locale, the 12-hour one for en-US.
                    <code>hour12Timer</code>
                    sets it.
                </p>
                <div class="input-group">
                    <label for="hour24">Time on the 24-hour clock:</label>
                    <input
                        id="hour24"
                        [formControl]="hour24TimeControl"
                        [ngxDateTime]="dt4"
                        [ngxDateTimeTrigger]="dt4"
                        placeholder="Choose time (24-hour)"
                    />
                    <ngx-date-time #dt4 pickerType="time" [hour12Timer]="false" />
                    @if (hour24Time()) {
                        <div class="selected-value">
                            Selected:
                            <strong>{{ hour24Time() | date: 'HH:mm' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.hour24Clock" />
            </section>

            <section class="demo-section">
                <h3 id="hour-input-title">🕓 Hour Input</h3>
                <p class="hint">
                    <code>ngx-hour-input</code>
                    is an hour without a picker: a number from 0 to 23, as in the timer. Here on the
                    24-hour clock, the arrows step by 2 hours from 8 to 20.
                </p>
                <div class="input-group" role="group" aria-labelledby="hour-input-title">
                    <ngx-hour-input
                        [formControl]="hourControl"
                        [hour12Timer]="false"
                        [step]="2"
                        [min]="8"
                        [max]="20"
                    />
                    <div class="selected-value">
                        Selected:
                        <strong>{{ hour() }}</strong>
                    </div>
                </div>
                <app-code [code]="code.hourInput" />
            </section>
        </div>
    `,
    styles: `
        :host {
            --demo-accent: #1976d2;
            --demo-tint: #e3f2fd;
            --demo-ink: #0d47a1;
        }

        .selected-value {
            margin-top: 0.5rem;
            padding: 0.5rem;
        }

        .selected-value strong {
            color: #1976d2;
        }
    `,
})
export class BasicUsage {
    protected readonly code = CODE;

    protected readonly dateOnlyControl = new FormControl<Date | null>(null);
    protected readonly dateOnly = controlValue(this.dateOnlyControl);
    protected readonly timeOnlyControl = new FormControl<Date | null>(null);
    protected readonly timeOnly = controlValue(this.timeOnlyControl);
    protected readonly dateTimeControl = new FormControl<Date | null>(null);
    protected readonly dateTime = controlValue(this.dateTimeControl);
    protected readonly hour24TimeControl = new FormControl<Date | null>(null);
    protected readonly hour24Time = controlValue(this.hour24TimeControl);
    protected readonly hourControl = new FormControl(14);
    protected readonly hour = controlValue(this.hourControl);
}
