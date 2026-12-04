import { Component, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import {
  OwlDateTime,
  OwlDateTimeTrigger,
  OwlDateTimeInput,
  DateView
} from '../../../projects/picker/src/public-api';

/**
 * Advanced Configuration Demo
 * Demonstrates min/max dates, filters, disabled dates, and other advanced features
 */
@Component({
  selector: 'app-advanced-config',
  imports: [
    ReactiveFormsModule,
    DatePipe,
    OwlDateTime,
    OwlDateTimeTrigger,
    OwlDateTimeInput
  ],
  template: `
    <div class="demo-container">
      <h2 class="demo-title">⚙️ Advanced Configuration</h2>
      <p class="demo-description">Min/max dates, filters, step intervals, and more.</p>

      <!-- Min/Max Dates -->
      <section class="demo-section">
        <h3>🔒 Min & Max Date Restrictions</h3>
        <p class="hint">Only dates in the next 30 days are selectable</p>
        <div class="input-group">
          <label for="min-max">Select date (next 30 days only):</label>
          <input
            id="min-max"
            [formControl]="minMaxDateControl"
            [min]="minDate()"
            [max]="maxDate()"
            [owlDateTime]="dt1"
            [owlDateTimeTrigger]="dt1"
            placeholder="Choose date">
          <owl-date-time #dt1 />
          <div class="info-box">
            <div><strong>Min Date:</strong> {{ minDate() | date:'fullDate' }}</div>
            <div><strong>Max Date:</strong> {{ maxDate() | date:'fullDate' }}</div>
          </div>
          @if (minMaxDate()) {
            <div class="selected-value">
              Selected: <strong>{{ minMaxDate() | date:'fullDate' }}</strong>
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [min]="min" [max]="max" [formControl]="date"&gt;
&lt;owl-date-time #picker /&gt;

min = new Date();
max = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);</code></pre>
      </section>

      <!-- Date Filter (Weekends Only) -->
      <section class="demo-section">
        <h3>🎯 Date Filter - Weekends Only</h3>
        <p class="hint">Only Saturday and Sunday are selectable</p>
        <div class="input-group">
          <label for="weekends">Select weekend date:</label>
          <input
            id="weekends"
            [formControl]="weekendDateControl"
            [owlDateTimeFilter]="weekendFilter"
            [owlDateTime]="dt2"
            [owlDateTimeTrigger]="dt2"
            placeholder="Choose weekend">
          <owl-date-time #dt2 />
          @if (weekendDate()) {
            <div class="selected-value">
              Selected: <strong>{{ weekendDate() | date:'EEEE, MMMM d, y' }}</strong>
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [owlDateTimeFilter]="weekendsOnly" [formControl]="date"&gt;
&lt;owl-date-time #picker /&gt;

weekendsOnly = (date: Date | null) =&gt; date?.getDay() === 0 || date?.getDay() === 6;</code></pre>
      </section>

      <!-- Date Filter (Weekdays Only) -->
      <section class="demo-section">
        <h3>💼 Date Filter - Weekdays Only</h3>
        <p class="hint">Only Monday to Friday are selectable</p>
        <div class="input-group">
          <label for="weekdays">Select weekday:</label>
          <input
            id="weekdays"
            [formControl]="weekdayDateControl"
            [owlDateTimeFilter]="weekdayFilter"
            [owlDateTime]="dt3"
            [owlDateTimeTrigger]="dt3"
            placeholder="Choose weekday">
          <owl-date-time #dt3 />
          @if (weekdayDate()) {
            <div class="selected-value">
              Selected: <strong>{{ weekdayDate() | date:'EEEE, MMMM d, y' }}</strong>
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [owlDateTimeFilter]="weekdaysOnly" [formControl]="date"&gt;
&lt;owl-date-time #picker /&gt;

weekdaysOnly = (date: Date | null) =&gt; !!date &amp;&amp; date.getDay() !== 0 &amp;&amp; date.getDay() !== 6;</code></pre>
      </section>

      <!-- Time Step Intervals -->
      <section class="demo-section">
        <h3>⏱️ Custom Time Step Intervals</h3>
        <p class="hint">Hours: 2h steps, Minutes: 15min steps, Seconds: 30s steps</p>
        <div class="input-group">
          <label for="time-steps">Select time with custom steps:</label>
          <input
            id="time-steps"
            [formControl]="timeStepsControl"
            [owlDateTime]="dt4"
            [owlDateTimeTrigger]="dt4"
            placeholder="Choose time">
          <owl-date-time
            #dt4
            [pickerType]="'timer'"
            [stepHour]="2"
            [stepMinute]="15"
            [stepSecond]="30"
            [showSecondsTimer]="true" />
          @if (timeSteps()) {
            <div class="selected-value">
              Selected: <strong>{{ timeSteps() | date:'HH:mm:ss' }}</strong>
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [formControl]="time"&gt;
&lt;owl-date-time #picker pickerType="timer" showSecondsTimer
               [stepHour]="2" [stepMinute]="15" [stepSecond]="30" /&gt;</code></pre>
      </section>

      <!-- First Day of Week -->
      <section class="demo-section">
        <h3>📆 Custom First Day of Week</h3>
        <p class="hint">Calendar starts on Monday</p>
        <div class="input-group">
          <label for="first-day">Select date (week starts Monday):</label>
          <input
            id="first-day"
            [formControl]="firstDayDateControl"
            [owlDateTime]="dt5"
            [owlDateTimeTrigger]="dt5"
            placeholder="Choose date">
          <owl-date-time
            #dt5
            [firstDayOfWeek]="1" />
          @if (firstDayDate()) {
            <div class="selected-value">
              Selected: <strong>{{ firstDayDate() | date:'fullDate' }}</strong>
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [formControl]="date"&gt;
&lt;!-- 0 is Sunday, 1 is Monday; the locale gives it by default --&gt;
&lt;owl-date-time #picker [firstDayOfWeek]="1" /&gt;

// Or for all the pickers, in the providers
provideOwlDateTime(&#123; firstDayOfWeek: 1 &#125;)</code></pre>
      </section>

      <!-- Hide Other Months -->
      <section class="demo-section">
        <h3>👁️ Hide Other Months</h3>
        <p class="hint">The month view leaves empty the days of the previous and the next month around the shown one.
          The months and the years switch as usual: use min and max to limit them.</p>
        <div class="input-group">
          <label for="hide-other">Select date (no days of the adjacent months):</label>
          <input
            id="hide-other"
            [formControl]="hideOtherDateControl"
            [owlDateTime]="dt6"
            [owlDateTimeTrigger]="dt6"
            placeholder="Choose date">
          <owl-date-time
            #dt6
            [hideOtherMonths]="true" />
          @if (hideOtherDate()) {
            <div class="selected-value">
              Selected: <strong>{{ hideOtherDate() | date:'fullDate' }}</strong>
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [formControl]="date"&gt;
&lt;owl-date-time #picker hideOtherMonths /&gt;</code></pre>
      </section>

      <!-- Start View -->
      <section class="demo-section">
        <h3>🎬 Custom Start View</h3>
        <p class="hint">Opens in year view instead of month view</p>
        <div class="input-group">
          <label for="start-view">Select date (starts in year view):</label>
          <input
            id="start-view"
            [formControl]="startViewDateControl"
            [owlDateTime]="dt7"
            [owlDateTimeTrigger]="dt7"
            placeholder="Choose date">
          <owl-date-time
            #dt7
            [startView]="DateView.YEAR" />
          @if (startViewDate()) {
            <div class="selected-value">
              Selected: <strong>{{ startViewDate() | date:'fullDate' }}</strong>
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [formControl]="date"&gt;
&lt;!-- 'month', 'year' or 'multi-years' --&gt;
&lt;owl-date-time #picker startView="year" /&gt;</code></pre>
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
      border-left: 4px solid #9c27b0;
    }

    h3 {
      margin-top: 0;
      color: #333;
      font-size: 1.3rem;
    }

    .hint {
      color: #666;
      font-size: 0.9rem;
      font-style: italic;
      margin-bottom: 1rem;
      padding: 0.5rem;
      background: #fff;
      border-left: 3px solid #9c27b0;
      border-radius: 2px;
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
      border-color: #9c27b0;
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
      padding: 0.75rem;
      background: #f3e5f5;
      border-radius: 4px;
      font-size: 0.9rem;
      color: #4a148c;
    }

    .selected-value strong {
      color: #7b1fa2;
    }
  `]
})
export class AdvancedConfig {
  DateView = DateView;

  // Min/Max dates
  minDate = signal<Date>(new Date());
  maxDate = signal<Date>(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
  readonly minMaxDateControl = new FormControl<Date | null>(null);
  readonly minMaxDate = toSignal(this.minMaxDateControl.valueChanges, {
    initialValue: this.minMaxDateControl.value
  });

  // Filtered dates
  readonly weekendDateControl = new FormControl<Date | null>(null);
  readonly weekendDate = toSignal(this.weekendDateControl.valueChanges, {
    initialValue: this.weekendDateControl.value
  });
  readonly weekdayDateControl = new FormControl<Date | null>(null);
  readonly weekdayDate = toSignal(this.weekdayDateControl.valueChanges, {
    initialValue: this.weekdayDateControl.value
  });

  // Time steps
  readonly timeStepsControl = new FormControl<Date | null>(null);
  readonly timeSteps = toSignal(this.timeStepsControl.valueChanges, {
    initialValue: this.timeStepsControl.value
  });

  // Other configs
  readonly firstDayDateControl = new FormControl<Date | null>(null);
  readonly firstDayDate = toSignal(this.firstDayDateControl.valueChanges, {
    initialValue: this.firstDayDateControl.value
  });
  readonly hideOtherDateControl = new FormControl<Date | null>(null);
  readonly hideOtherDate = toSignal(this.hideOtherDateControl.valueChanges, {
    initialValue: this.hideOtherDateControl.value
  });
  readonly startViewDateControl = new FormControl<Date | null>(null);
  readonly startViewDate = toSignal(this.startViewDateControl.valueChanges, {
    initialValue: this.startViewDateControl.value
  });

  // Filter for weekends only (Saturday = 6, Sunday = 0)
  weekendFilter = (d: Date | null): boolean => {
    const day = d?.getDay();
    return day === 0 || day === 6;
  };

  // Filter for weekdays only (Monday = 1 to Friday = 5)
  weekdayFilter = (d: Date | null): boolean => {
    const day = d?.getDay() ?? 0;
    return day >= 1 && day <= 5;
  };
}
