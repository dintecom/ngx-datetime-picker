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
    minMax: [
        html`
            <input
                [ngxDateTime]="picker"
                [ngxDateTimeTrigger]="picker"
                [min]="min"
                [max]="max"
                [formControl]="date"
            />
            <ngx-date-time #picker pickerType="date" />
        `,
        ts`readonly min = new Date();
readonly max = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);`,
    ],
    dateFilter: [
        html`
            <input
                [ngxDateTime]="picker"
                [ngxDateTimeTrigger]="picker"
                [ngxDateTimeFilter]="weekdaysOnly"
                [formControl]="date"
            />
            <ngx-date-time #picker pickerType="date" />
        `,
        ts`readonly weekdaysOnly = (date: Date | null) => !!date && date.getDay() !== 0 && date.getDay() !== 6;`,
    ],
    timeSteps: html`
        <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="time" />
        <ngx-date-time
            #picker
            pickerType="time"
            showSecondsTimer
            [stepHour]="2"
            [stepMinute]="15"
            [stepSecond]="30"
        />
    `,
    firstDayOfWeek: [
        html`
            <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="date" />
            <!-- 0 is Sunday, 1 is Monday; the locale gives it by default -->
            <ngx-date-time #picker pickerType="date" [firstDayOfWeek]="1" />
        `,
        ts`// Or for all the pickers, in the providers
provideNgxDateTime({ firstDayOfWeek: 1 })`,
    ],
    calendarWeeks: html`
        <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="date" />
        <ngx-date-time #picker pickerType="date" showCalendarWeeks />
    `,
    hideOtherMonths: html`
        <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="date" />
        <ngx-date-time #picker pickerType="date" hideOtherMonths />
    `,
    startView: html`
        <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="date" />
        <!-- 'month', 'year' or 'multi-year' -->
        <ngx-date-time #picker pickerType="date" startView="year" />
    `,
};

@Component({
    selector: 'app-advanced-config',
    imports: [
        Code,
        ReactiveFormsModule,
        DatePipe,
        NgxDateTime,
        NgxDateTimeTrigger,
        NgxDateTimeInput,
    ],
    template: `
        <div class="demo-container boxed-hints">
            <h2 class="demo-title">⚙️ Advanced Configuration</h2>
            <p class="demo-description">Min/max dates, filters, step intervals, and more.</p>

            <section class="demo-section">
                <h3>🔒 Min & Max Date Restrictions</h3>
                <p class="hint">Only dates in the next 30 days are selectable</p>
                <div class="input-group">
                    <label for="min-max">Select date (next 30 days only):</label>
                    <input
                        id="min-max"
                        [formControl]="minMaxDateControl"
                        [min]="min"
                        [max]="max"
                        [ngxDateTime]="dt1"
                        [ngxDateTimeTrigger]="dt1"
                        placeholder="Choose date"
                    />
                    <ngx-date-time #dt1 pickerType="date" />
                    <div class="info-box">
                        <div>
                            <strong>Min Date:</strong>
                            {{ min | date: 'fullDate' }}
                        </div>
                        <div>
                            <strong>Max Date:</strong>
                            {{ max | date: 'fullDate' }}
                        </div>
                    </div>
                    @if (minMaxDate()) {
                        <div class="selected-value">
                            Selected:
                            <strong>{{ minMaxDate() | date: 'fullDate' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.minMax" />
            </section>

            <section class="demo-section">
                <h3>🎯 Date Filter</h3>
                <p class="hint">
                    The filter disables dates in the calendar and gives a typed one the
                    ngxDateTimeFilter error: here only Monday to Friday are selectable
                </p>
                <div class="input-group">
                    <label for="weekdays">Select weekday:</label>
                    <input
                        id="weekdays"
                        [formControl]="weekdayDateControl"
                        [ngxDateTimeFilter]="weekdaysOnly"
                        [ngxDateTime]="dt2"
                        [ngxDateTimeTrigger]="dt2"
                        placeholder="Choose weekday"
                    />
                    <ngx-date-time #dt2 pickerType="date" />
                    @if (weekdayDate()) {
                        <div class="selected-value">
                            Selected:
                            <strong>{{ weekdayDate() | date: 'EEEE, MMMM d, y' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.dateFilter" />
            </section>

            <section class="demo-section">
                <h3>⏱️ Custom Time Step Intervals</h3>
                <p class="hint">Hours: 2h steps, Minutes: 15min steps, Seconds: 30s steps</p>
                <div class="input-group">
                    <label for="time-steps">Select time with custom steps:</label>
                    <input
                        id="time-steps"
                        [formControl]="timeStepsControl"
                        [ngxDateTime]="dt3"
                        [ngxDateTimeTrigger]="dt3"
                        placeholder="Choose time"
                    />
                    <ngx-date-time
                        #dt3
                        pickerType="time"
                        showSecondsTimer
                        [stepHour]="2"
                        [stepMinute]="15"
                        [stepSecond]="30"
                    />
                    @if (timeSteps()) {
                        <div class="selected-value">
                            Selected:
                            <strong>{{ timeSteps() | date: 'HH:mm:ss' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.timeSteps" />
            </section>

            <section class="demo-section">
                <h3>📆 Custom First Day of Week</h3>
                <p class="hint">Calendar starts on Monday</p>
                <div class="input-group">
                    <label for="first-day">Select date (week starts Monday):</label>
                    <input
                        id="first-day"
                        [formControl]="firstDayDateControl"
                        [ngxDateTime]="dt4"
                        [ngxDateTimeTrigger]="dt4"
                        placeholder="Choose date"
                    />
                    <ngx-date-time #dt4 pickerType="date" [firstDayOfWeek]="1" />
                    @if (firstDayDate()) {
                        <div class="selected-value">
                            Selected:
                            <strong>{{ firstDayDate() | date: 'fullDate' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.firstDayOfWeek" />
            </section>

            <section class="demo-section">
                <h3>📊 Calendar Weeks</h3>
                <p class="hint">
                    The numbers of the weeks, counted by the rule of the region of the locale
                </p>
                <div class="input-group">
                    <label for="weeks">Calendar with week numbers:</label>
                    <input
                        id="weeks"
                        [formControl]="weeksDateControl"
                        [ngxDateTime]="dt5"
                        [ngxDateTimeTrigger]="dt5"
                        placeholder="See week numbers"
                    />
                    <ngx-date-time #dt5 pickerType="date" showCalendarWeeks />
                    @if (weeksDate()) {
                        <div class="selected-value">
                            Selected:
                            <strong>{{ weeksDate() | date: 'fullDate' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.calendarWeeks" />
            </section>

            <section class="demo-section">
                <h3>👁️ Hide Other Months</h3>
                <p class="hint">
                    The month view leaves empty the days of the previous and the next month around
                    the shown one. The months and the years switch as usual: use min and max to
                    limit them.
                </p>
                <div class="input-group">
                    <label for="hide-other">Select date (no days of the adjacent months):</label>
                    <input
                        id="hide-other"
                        [formControl]="hideOtherDateControl"
                        [ngxDateTime]="dt6"
                        [ngxDateTimeTrigger]="dt6"
                        placeholder="Choose date"
                    />
                    <ngx-date-time #dt6 pickerType="date" hideOtherMonths />
                    @if (hideOtherDate()) {
                        <div class="selected-value">
                            Selected:
                            <strong>{{ hideOtherDate() | date: 'fullDate' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.hideOtherMonths" />
            </section>

            <section class="demo-section">
                <h3>🎬 Custom Start View</h3>
                <p class="hint">Opens in year view instead of month view</p>
                <div class="input-group">
                    <label for="start-view">Select date (starts in year view):</label>
                    <input
                        id="start-view"
                        [formControl]="startViewDateControl"
                        [ngxDateTime]="dt7"
                        [ngxDateTimeTrigger]="dt7"
                        placeholder="Choose date"
                    />
                    <ngx-date-time #dt7 pickerType="date" startView="year" />
                    @if (startViewDate()) {
                        <div class="selected-value">
                            Selected:
                            <strong>{{ startViewDate() | date: 'fullDate' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.startView" />
            </section>
        </div>
    `,
    styles: `
        :host {
            --demo-accent: #9c27b0;
            --demo-tint: #f3e5f5;
            --demo-ink: #4a148c;
        }

        .info-box {
            padding: 0.75rem;
            background: #fff;
            border: 1px solid #ddd;
            border-radius: 4px;
            font-size: 0.9rem;
        }

        .info-box > div {
            margin-bottom: 0.25rem;
        }

        .info-box > div:last-child {
            margin-bottom: 0;
        }

        .selected-value {
            margin-top: 0.5rem;
        }

        .selected-value strong {
            color: #7b1fa2;
        }
    `,
})
export class AdvancedConfig {
    protected readonly code = CODE;

    protected readonly min = new Date();
    protected readonly max = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    protected readonly minMaxDateControl = new FormControl<Date | null>(null);
    protected readonly minMaxDate = controlValue(this.minMaxDateControl);

    protected readonly weekdayDateControl = new FormControl<Date | null>(null);
    protected readonly weekdayDate = controlValue(this.weekdayDateControl);

    protected readonly timeStepsControl = new FormControl<Date | null>(null);
    protected readonly timeSteps = controlValue(this.timeStepsControl);

    protected readonly firstDayDateControl = new FormControl<Date | null>(null);
    protected readonly firstDayDate = controlValue(this.firstDayDateControl);
    protected readonly weeksDateControl = new FormControl<Date | null>(null);
    protected readonly weeksDate = controlValue(this.weeksDateControl);
    protected readonly hideOtherDateControl = new FormControl<Date | null>(null);
    protected readonly hideOtherDate = controlValue(this.hideOtherDateControl);
    protected readonly startViewDateControl = new FormControl<Date | null>(null);
    protected readonly startViewDate = controlValue(this.startViewDateControl);

    protected readonly weekdaysOnly = (date: Date | null): boolean =>
        !!date && date.getDay() !== 0 && date.getDay() !== 6;
}
