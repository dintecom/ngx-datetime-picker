import { Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import {
  OwlDateTime,
  OwlDateTimeTrigger,
  OwlDateTimeInput
} from '../../../projects/picker/src/public-api';

/**
 * Basic Usage Demo
 * Demonstrates simple date, time, and datetime pickers
 */
@Component({
  selector: 'app-basic-usage',
  imports: [
    ReactiveFormsModule,
    DatePipe,
    OwlDateTime,
    OwlDateTimeTrigger,
    OwlDateTimeInput
  ],
  template: `
    <div class="demo-container">
      <h2 class="demo-title">📅 Basic Usage</h2>
      <p class="demo-description">Simple examples of date, time, and datetime pickers with default settings.</p>

      <!-- Date Picker -->
      <section class="demo-section">
        <h3>📅 Date Picker Only</h3>
        <div class="input-group">
          <label for="date-only">Select a date:</label>
          <input
            id="date-only"
            [formControl]="dateOnlyControl"
            [owlDateTime]="dt1"
            [owlDateTimeTrigger]="dt1"
            placeholder="Choose date">
          <owl-date-time #dt1 [pickerType]="'calendar'" />
          @if (dateOnly()) {
            <div class="selected-value">
              Selected: <strong>{{ dateOnly() | date:'fullDate' }}</strong>
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [formControl]="date"&gt;
&lt;owl-date-time #picker pickerType="calendar" /&gt;</code></pre>
      </section>

      <!-- Time Picker -->
      <section class="demo-section">
        <h3>⏰ Time Picker Only</h3>
        <div class="input-group">
          <label for="time-only">Select a time:</label>
          <input
            id="time-only"
            [formControl]="timeOnlyControl"
            [owlDateTime]="dt2"
            [owlDateTimeTrigger]="dt2"
            placeholder="Choose time">
          <owl-date-time
            #dt2
            [pickerType]="'timer'"
            [showSecondsTimer]="true" />
          @if (timeOnly()) {
            <div class="selected-value">
              Selected: <strong>{{ timeOnly() | date:'medium' }}</strong>
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [formControl]="time"&gt;
&lt;owl-date-time #picker pickerType="timer" showSecondsTimer /&gt;</code></pre>
      </section>

      <!-- DateTime Picker -->
      <section class="demo-section">
        <h3>📆 Date & Time Picker</h3>
        <div class="input-group">
          <label for="datetime">Select date and time:</label>
          <input
            id="datetime"
            [formControl]="dateTimeControl"
            [owlDateTime]="dt3"
            [owlDateTimeTrigger]="dt3"
            placeholder="Choose date and time">
          <owl-date-time #dt3 [pickerType]="'both'" />
          @if (dateTime()) {
            <div class="selected-value">
              Selected: <strong>{{ dateTime() | date:'full' }}</strong>
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [formControl]="dateTime"&gt;
&lt;!-- 'both' is the default --&gt;
&lt;owl-date-time #picker pickerType="both" /&gt;</code></pre>
      </section>

      <!-- 12-Hour Format -->
      <section class="demo-section">
        <h3>🕐 12-Hour Format</h3>
        <div class="input-group">
          <label for="hour12">Time in 12-hour format:</label>
          <input
            id="hour12"
            [formControl]="hour12TimeControl"
            [owlDateTime]="dt4"
            [owlDateTimeTrigger]="dt4"
            placeholder="Choose time (12-hour)">
          <owl-date-time
            #dt4
            [pickerType]="'timer'"
            [hour12Timer]="true" />
          @if (hour12Time()) {
            <div class="selected-value">
              Selected: <strong>{{ hour12Time() | date:'short' }}</strong>
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [formControl]="time"&gt;
&lt;owl-date-time #picker pickerType="timer" hour12Timer /&gt;</code></pre>
      </section>
    </div>
  `,
  styles: [`
    .demo-container {
      padding: 2rem;
      max-width: 800px;
      margin: 0 auto;
    }

    .demo-section {
      margin-bottom: 2.5rem;
      padding: 1.5rem;
      background: #f8f9fa;
      border-radius: 8px;
      border-left: 4px solid #1976d2;
    }

    h3 {
      margin-top: 0;
      color: #333;
      font-size: 1.3rem;
    }

    .input-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    label {
      font-weight: 500;
      color: #555;
    }

    input {
      padding: 0.75rem;
      border: 2px solid #ddd;
      border-radius: 4px;
      font-size: 1rem;
      transition: border-color 0.2s;
    }

    input:focus {
      outline: none;
      border-color: #1976d2;
    }

    .selected-value {
      margin-top: 0.5rem;
      padding: 0.5rem;
      background: #e3f2fd;
      border-radius: 4px;
      font-size: 0.9rem;
      color: #0d47a1;
    }

    .selected-value strong {
      color: #1976d2;
    }
  `]
})
export class BasicUsage {
  readonly dateOnlyControl = new FormControl<Date | null>(null);
  readonly dateOnly = toSignal(this.dateOnlyControl.valueChanges, {
    initialValue: this.dateOnlyControl.value
  });
  readonly timeOnlyControl = new FormControl<Date | null>(null);
  readonly timeOnly = toSignal(this.timeOnlyControl.valueChanges, {
    initialValue: this.timeOnlyControl.value
  });
  readonly dateTimeControl = new FormControl<Date | null>(null);
  readonly dateTime = toSignal(this.dateTimeControl.valueChanges, {
    initialValue: this.dateTimeControl.value
  });
  readonly hour12TimeControl = new FormControl<Date | null>(null);
  readonly hour12Time = toSignal(this.hour12TimeControl.valueChanges, {
    initialValue: this.hour12TimeControl.value
  });
}
