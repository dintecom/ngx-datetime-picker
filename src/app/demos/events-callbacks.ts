import { DatePipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
    NgxDateTime,
    NgxDateTimeInput,
    NgxDateTimeInputEvent,
    NgxDateTimeTrigger,
} from '../../../projects/picker/src/public-api';
import { Code, html, ts } from '../code';
import { controlValue } from '../control-value';

interface EventLog {
    timestamp: Date;
    event: string;
    data: unknown;
}

const CODE = {
    allEvents: [
        html`
            <input
                [ngxDateTime]="picker"
                [ngxDateTimeTrigger]="picker"
                [formControl]="date"
                (dateTimeInput)="onDateTimeInput($event)"
                (dateTimeChange)="onDateTimeChange($event)"
            />
            <ngx-date-time
                #picker
                (pickerOpening)="onOpening()"
                (beforePickerOpen)="onBeforeOpen()"
                (afterPickerOpen)="onAfterOpen()"
                (beforePickerClose)="onBeforeClose()"
                (afterPickerClosed)="onAfterClosed($event)"
                (yearSelected)="onYearSelected($event)"
                (monthSelected)="onMonthSelected($event)"
                (dateSelected)="onDateSelected($event)"
            />
        `,
        ts`// dateTimeInput: the value changes, on typing or when it is confirmed in the picker
// dateTimeChange: the value is committed, by the change event of the input or in the picker
onDateTimeChange(event: NgxDateTimeInputEvent<Date>) {
  // event.value: a date, or the 'from' and 'to' dates in the range modes
}`,
    ],
    yearSelectionEvent: [
        html`
            <ngx-date-time #picker startView="multi-year" (yearSelected)="onYear($event)" />
        `,
        ts`onYear(year: Date) {
  // January 1 of the clicked year
}`,
    ],
    monthSelectionEvent: [
        html`
            <ngx-date-time #picker startView="year" (monthSelected)="onMonth($event)" />
        `,
        ts`onMonth(month: Date) {
  // The first day of the clicked month
}`,
    ],
};

@Component({
    selector: 'app-events-callbacks',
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
            <h2 class="demo-title">📡 Events & Callbacks</h2>
            <p class="demo-description">Monitor and respond to picker events in real-time.</p>

            <section class="demo-section">
                <!-- The popup opens under the input, the log beside it stays in sight -->
                <div class="events-layout">
                    <div>
                        <h3>📡 All Events</h3>
                        <div class="input-group">
                            <label for="events">Interact with this picker:</label>
                            <input
                                id="events"
                                [formControl]="eventDateControl"
                                [ngxDateTime]="dt1"
                                [ngxDateTimeTrigger]="dt1"
                                (dateTimeInput)="onDateTimeInput($event)"
                                (dateTimeChange)="onDateTimeChange($event)"
                                placeholder="Choose date"
                            />
                            <ngx-date-time
                                #dt1
                                (pickerOpening)="onOpening()"
                                (beforePickerOpen)="onBeforeOpen()"
                                (afterPickerOpen)="onAfterOpen()"
                                (beforePickerClose)="onBeforeClose()"
                                (afterPickerClosed)="onAfterClosed($event)"
                                (yearSelected)="onYearSelected($event)"
                                (monthSelected)="onMonthSelected($event)"
                                (dateSelected)="onDateSelected($event)"
                            />

                            @if (eventDate()) {
                                <div class="selected-value">
                                    Current Value:
                                    <strong>{{ eventDate() | date: 'full' }}</strong>
                                </div>
                            }
                        </div>
                    </div>

                    <div class="event-log">
                        <div class="log-header">
                            <h4>Event Log</h4>
                            <button (click)="clearLog()" class="btn-clear">Clear Log</button>
                        </div>
                        <div class="log-content">
                            @if (eventLogs().length === 0) {
                                <p class="no-events">No events yet. Interact with the picker.</p>
                            }
                            @for (log of eventLogs(); track log) {
                                <div class="log-entry" [class]="'event-' + log.event">
                                    <span class="log-time">
                                        {{ log.timestamp | date: 'HH:mm:ss.SSS' }}
                                    </span>
                                    <span class="log-event">{{ log.event }}</span>
                                    <span class="log-data">{{ formatData(log.data) }}</span>
                                </div>
                            }
                        </div>
                    </div>
                </div>
                <app-code [code]="code.allEvents" />
            </section>

            <section class="demo-section">
                <h3>📅 Year Selection Event</h3>
                <div class="input-group">
                    <label for="year-select">Click on a year in multi-year view:</label>
                    <input
                        id="year-select"
                        [formControl]="yearDateControl"
                        [ngxDateTime]="dt2"
                        [ngxDateTimeTrigger]="dt2"
                        placeholder="Choose date"
                    />
                    <ngx-date-time #dt2 startView="multi-year" (yearSelected)="onYear($event)" />
                    @if (selectedYear()) {
                        <div class="event-highlight">
                            Year Selected:
                            <strong>{{ selectedYear() | date: 'yyyy' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.yearSelectionEvent" />
            </section>

            <section class="demo-section">
                <h3>📆 Month Selection Event</h3>
                <div class="input-group">
                    <label for="month-select">Click on a month in year view:</label>
                    <input
                        id="month-select"
                        [formControl]="monthDateControl"
                        [ngxDateTime]="dt3"
                        [ngxDateTimeTrigger]="dt3"
                        placeholder="Choose date"
                    />
                    <ngx-date-time #dt3 startView="year" (monthSelected)="onMonth($event)" />
                    @if (selectedMonth()) {
                        <div class="event-highlight">
                            Month Selected:
                            <strong>{{ selectedMonth() | date: 'MMMM yyyy' }}</strong>
                        </div>
                    }
                </div>
                <app-code [code]="code.monthSelectionEvent" />
            </section>
        </div>
    `,
    styles: `
        :host {
            --demo-width: 900px;
            --demo-accent: #e91e63;
            --demo-tint: #fce4ec;
            --demo-ink: #880e4f;
        }

        /* The input with its popup of 18.5em on the left, the log on the right */
        .events-layout {
            display: grid;
            grid-template-columns: 20rem minmax(0, 1fr);
            gap: 1.5rem;
            align-items: start;
        }

        @media (max-width: 768px) {
            .events-layout {
                grid-template-columns: minmax(0, 1fr);
            }
        }

        .event-log {
            background: white;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .log-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 1rem;
            background: #e91e63;
            color: white;
        }

        .log-header h4 {
            margin: 0;
            font-size: 1.1rem;
        }

        .btn-clear {
            padding: 0.5rem 1rem;
            background: white;
            color: #e91e63;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-weight: 600;
            transition: all 0.2s;
        }

        .btn-clear:hover {
            background: #fce4ec;
        }

        .log-content {
            max-height: 400px;
            overflow-y: auto;
            padding: 1rem;
        }

        .no-events {
            text-align: center;
            color: #999;
            padding: 2rem;
            font-style: italic;
        }

        /* The time, the event and the data in columns; the data goes under them when it does not fit beside */
        .log-entry {
            display: flex;
            flex-wrap: wrap;
            align-items: baseline;
            gap: 0.25rem 1rem;
            padding: 0.75rem;
            margin-bottom: 0.5rem;
            border-radius: 4px;
            font-size: 0.9rem;
            border-left: 3px solid;
            animation: slideIn 0.3s ease;
        }

        @keyframes slideIn {
            from {
                opacity: 0;
                transform: translateX(-10px);
            }
            to {
                opacity: 1;
                transform: translateX(0);
            }
        }

        .log-entry.event-dateTimeInput,
        .log-entry.event-dateTimeChange {
            background: #fffde7;
            border-color: #fbc02d;
        }

        .log-entry.event-pickerOpening,
        .log-entry.event-beforePickerOpen {
            background: #fff3e0;
            border-color: #ff9800;
        }

        .log-entry.event-afterPickerOpen {
            background: #e8f5e9;
            border-color: #4caf50;
        }

        .log-entry.event-beforePickerClose {
            background: #ede7f6;
            border-color: #673ab7;
        }

        .log-entry.event-afterPickerClosed {
            background: #fce4ec;
            border-color: #e91e63;
        }

        .log-entry.event-yearSelected {
            background: #e3f2fd;
            border-color: #2196f3;
        }

        .log-entry.event-monthSelected {
            background: #f3e5f5;
            border-color: #9c27b0;
        }

        .log-entry.event-dateSelected {
            background: #e0f2f1;
            border-color: #009688;
        }

        .log-time {
            flex: 0 0 12ch;
            color: #666;
            font-family: monospace;
        }

        /* As wide as the longest event, beforePickerClose, so the data of the entries start in one column */
        .log-event {
            flex: 0 0 9.5rem;
            font-weight: 600;
            color: #333;
        }

        .log-data {
            flex: 1 0 auto;
            max-width: 100%;
            color: #555;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        .event-highlight {
            padding: 1rem;
            background: #fce4ec;
            border-radius: 4px;
            color: #880e4f;
            font-size: 1.1rem;
            text-align: center;
            margin-top: 0.5rem;
            animation: pulse 0.5s ease;
        }

        @keyframes pulse {
            0%,
            100% {
                transform: scale(1);
            }
            50% {
                transform: scale(1.05);
            }
        }
    `,
})
export class EventsCallbacks {
    protected readonly code = CODE;

    protected readonly eventDateControl = new FormControl<Date | null>(null);
    protected readonly eventDate = controlValue(this.eventDateControl);
    protected readonly yearDateControl = new FormControl<Date | null>(null);
    protected readonly monthDateControl = new FormControl<Date | null>(null);

    protected readonly eventLogs = signal<EventLog[]>([]);

    protected readonly selectedYear = signal<Date | null>(null);
    protected readonly selectedMonth = signal<Date | null>(null);

    private addLog(event: string, data: unknown): void {
        const newLog: EventLog = {
            timestamp: new Date(),
            event,
            data,
        };
        this.eventLogs.update(logs => [newLog, ...logs].slice(0, 50));
    }

    protected onDateTimeInput(event: NgxDateTimeInputEvent<Date>): void {
        this.addLog('dateTimeInput', event.value);
    }

    protected onDateTimeChange(event: NgxDateTimeInputEvent<Date>): void {
        this.addLog('dateTimeChange', event.value);
    }

    protected onOpening(): void {
        this.addLog('pickerOpening', null);
    }

    protected onBeforeOpen(): void {
        this.addLog('beforePickerOpen', null);
    }

    protected onAfterOpen(): void {
        this.addLog('afterPickerOpen', null);
    }

    protected onBeforeClose(): void {
        this.addLog('beforePickerClose', null);
    }

    protected onAfterClosed(data: unknown): void {
        this.addLog('afterPickerClosed', data);
    }

    protected onYearSelected(date: Date): void {
        this.addLog('yearSelected', date);
    }

    protected onMonthSelected(date: Date): void {
        this.addLog('monthSelected', date);
    }

    protected onDateSelected(date: Date): void {
        this.addLog('dateSelected', date);
    }

    protected onYear(date: Date): void {
        this.selectedYear.set(date);
    }

    protected onMonth(date: Date): void {
        this.selectedMonth.set(date);
    }

    protected clearLog(): void {
        this.eventLogs.set([]);
    }

    protected formatData(data: unknown): string {
        if (!data) return '—';
        if (data instanceof Date) {
            return data.toLocaleString();
        }
        if (Array.isArray(data)) {
            return data.map(d => (d instanceof Date ? d.toLocaleDateString() : d)).join(', ');
        }
        return JSON.stringify(data);
    }
}
