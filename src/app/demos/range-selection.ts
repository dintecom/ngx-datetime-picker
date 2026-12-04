import { Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DatePipe, JsonPipe } from '@angular/common';
import {
  OwlDateTime,
  OwlDateTimeTrigger,
  OwlDateTimeInput
} from '../../../projects/picker/src/public-api';

/**
 * Range Selection Demo
 * Demonstrates date range picking with various modes
 */
@Component({
  selector: 'app-range-selection',
    imports: [
        ReactiveFormsModule,
        DatePipe,
        OwlDateTime,
        OwlDateTimeTrigger,
        OwlDateTimeInput,
        JsonPipe
    ],
  template: `
    <div class="demo-container">
      <h2 class="demo-title">📊 Range Selection</h2>
      <p class="demo-description">Select date ranges for bookings, reports, and more.</p>

      <!-- Full Range -->
      <section class="demo-section">
        <h3>📊 Date Range (From & To)</h3>
        <div class="input-group">
          <label for="date-range">Select date range:</label>
          <input
            id="date-range"
            [formControl]="dateRangeControl"
            [selectMode]="'range'"
            [owlDateTime]="dt1"
            [owlDateTimeTrigger]="dt1"
            placeholder="Choose date range">
          <owl-date-time #dt1 />
          @if (dateRange()[0] && dateRange()[1]) {
            <div class="selected-value">
              <div><strong>From:</strong> {{ dateRange()[0] | date:'fullDate' }}</div>
              <div><strong>To:</strong> {{ dateRange()[1] | date:'fullDate' }}</div>
              <div class="range-info">
                Duration: <strong>{{ calculateDays(dateRange()[0], dateRange()[1]) }} days</strong>
              </div>
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" selectMode="range" [formControl]="range"&gt;
&lt;owl-date-time #picker /&gt;

readonly range = new FormControl&lt;(Date | null)[]&gt;([], &#123; nonNullable: true &#125;); // [from, to]</code></pre>
      </section>

      <!-- DateTime Range -->
      <section class="demo-section">
        <h3>⏱️ DateTime Range</h3>
        <div class="input-group">
          <label for="datetime-range">Select datetime range:</label>
          <input
            id="datetime-range"
            [formControl]="dateTimeRangeControl"
            [selectMode]="'range'"
            [owlDateTime]="dt2"
            [owlDateTimeTrigger]="dt2"
            placeholder="Choose datetime range">
          <owl-date-time #dt2 [pickerType]="'both'" />
          @if (dateTimeRange()[0] && dateTimeRange()[1]) {
            <div class="selected-value">
              <div><strong>Start:</strong> {{ dateTimeRange()[0] | date:'medium' }}</div>
              <div><strong>End:</strong> {{ dateTimeRange()[1] | date:'medium' }}</div>
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" selectMode="range" [formControl]="range"&gt;
&lt;owl-date-time #picker pickerType="both" /&gt;</code></pre>
      </section>

      <!-- Range From -->
      <section class="demo-section">
        <h3>➡️ Range From (Start Date Only)</h3>
        <div class="input-group">
          <label for="range-from">Select start date:</label>
          <input
            id="range-from"
            [formControl]="rangeFromControl"
            [selectMode]="'rangeFrom'"
            [owlDateTime]="dt3"
            [owlDateTimeTrigger]="dt3"
            placeholder="Choose start date">
          <owl-date-time #dt3 />
          @if (rangeFrom()[0]) {
            <div class="selected-value">
              <strong>Start Date:</strong> {{ rangeFrom()[0] | date:'fullDate' }}
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;!-- The picker sets the 'from' of the range, the 'to' stays --&gt;
&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" selectMode="rangeFrom" [formControl]="range"&gt;
&lt;owl-date-time #picker /&gt;</code></pre>
      </section>

      <!-- Range To -->
      <section class="demo-section">
        <h3>⬅️ Range To (End Date Only)</h3>
        <div class="input-group">
          <label for="range-to">Select end date:</label>
          <input
            id="range-to"
            [formControl]="rangeToControl"
            [selectMode]="'rangeTo'"
            [owlDateTime]="dt4"
            [owlDateTimeTrigger]="dt4"
            placeholder="Choose end date">
          <owl-date-time #dt4 />
          @if (rangeTo()[1]) {
            <div class="selected-value">
              <strong>End Date:</strong> {{ rangeTo()[1] | date:'fullDate' }}
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;!-- The picker sets the 'to' of the range, the 'from' stays --&gt;
&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" selectMode="rangeTo" [formControl]="range"&gt;
&lt;owl-date-time #picker /&gt;</code></pre>
      </section>

      <!-- Pre-filled Range -->
      <section class="demo-section">
        <h3>✨ Pre-filled Range</h3>
        <p class="hint">Range is pre-filled with last 7 days</p>
        <div class="input-group">
          <label for="prefilled-range">Pre-filled date range:</label>
          <input
            id="prefilled-range"
            [formControl]="prefilledRangeControl"
            [selectMode]="'range'"
            [owlDateTime]="dt5"
            [owlDateTimeTrigger]="dt5"
            placeholder="Pre-filled range">
          <owl-date-time
            #dt5
            [startAt]="prefilledRange()[0]"
            [endAt]="prefilledRange()[1]" />
          @if (prefilledRange()[0] && prefilledRange()[1]) {
            <div class="selected-value">
              <div><strong>From:</strong> {{ prefilledRange()[0] | date:'shortDate' }}</div>
              <div><strong>To:</strong> {{ prefilledRange()[1] | date:'shortDate' }}</div>
            </div>
          }
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" selectMode="range" [formControl]="rangeControl"&gt;
&lt;owl-date-time #picker [startAt]="range()[0]" [endAt]="range()[1]" /&gt;

const DAY = 24 * 60 * 60 * 1000;
readonly rangeControl = new FormControl([new Date(Date.now() - 6 * DAY), new Date()], &#123; nonNullable: true &#125;);
// The value as a signal: the template follows it in OnPush components
readonly range = toSignal(this.rangeControl.valueChanges, &#123; initialValue: this.rangeControl.value &#125;);</code></pre>
      </section>

      <!-- Test Issue #229: null end date -->
      <section class="demo-section">
        <h3>🐛 Test: Null End Date (Issue #229)</h3>
        <p class="hint">Select only start date and confirm. End date should remain null, not 1/1/1970.</p>
        <div class="input-group">
          <label for="test-range">Test range picker:</label>
          <input
            id="test-range"
            [formControl]="testRangeControl"
            [selectMode]="'range'"
            [owlDateTime]="dt6"
            [owlDateTimeTrigger]="dt6"
            placeholder="Select range">
          <owl-date-time #dt6 [pickerMode]="'dialog'" />
          <div class="selected-value">
            <div><strong>Raw value:</strong> {{ testRange() | json }}</div>
            @if (testRange()[0]) {
              <div><strong>Start:</strong> {{ testRange()[0] | date:'medium' }}</div>
            }
            @if (testRange()[1]) {
              <div><strong>End:</strong> {{ testRange()[1] | date:'medium' }}</div>
            } @else if (testRange()[0]) {
              <div><strong>End:</strong> null (correct!)</div>
            }
            @if (isEpochDate(testRange()[1])) {
              <div class="error"><strong>⚠️ BUG: End date is set to epoch (1/1/1970) instead of null!</strong></div>
            }
          </div>
        </div>
        <pre class="demo-code"><code>&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" selectMode="range" [formControl]="range"&gt;
&lt;owl-date-time #picker pickerMode="dialog" /&gt;</code></pre>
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
      border-left: 4px solid #4caf50;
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
      border-color: #4caf50;
    }

    .selected-value {
      margin-top: 0.5rem;
      padding: 0.75rem;
      background: #e8f5e9;
      border-radius: 4px;
      font-size: 0.9rem;
      color: #1b5e20;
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

    .range-info {
      margin-top: 0.5rem;
      padding-top: 0.5rem;
      border-top: 1px solid #c8e6c9;
    }

    .error {
      background: #ffebee;
      color: #c62828;
      padding: 0.5rem;
      border-radius: 4px;
      margin-top: 0.5rem;
      border-left: 3px solid #c62828;
    }
  `]
})
export class RangeSelection {
  readonly dateRangeControl = new FormControl<Date[]>([], { nonNullable: true });
  readonly dateRange = toSignal(this.dateRangeControl.valueChanges, {
    initialValue: this.dateRangeControl.value
  });
  readonly dateTimeRangeControl = new FormControl<Date[]>([], { nonNullable: true });
  readonly dateTimeRange = toSignal(this.dateTimeRangeControl.valueChanges, {
    initialValue: this.dateTimeRangeControl.value
  });
  readonly rangeFromControl = new FormControl<Date[]>([], { nonNullable: true });
  readonly rangeFrom = toSignal(this.rangeFromControl.valueChanges, {
    initialValue: this.rangeFromControl.value
  });
  readonly rangeToControl = new FormControl<Date[]>([], { nonNullable: true });
  readonly rangeTo = toSignal(this.rangeToControl.valueChanges, {
    initialValue: this.rangeToControl.value
  });
  readonly testRangeControl = new FormControl<Date[]>([], { nonNullable: true });
  readonly testRange = toSignal(this.testRangeControl.valueChanges, {
    initialValue: this.testRangeControl.value
  });

  // Pre-filled with last 7 days
  readonly prefilledRangeControl = new FormControl<Date[]>([
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    new Date()
  ], { nonNullable: true });
  readonly prefilledRange = toSignal(this.prefilledRangeControl.valueChanges, {
    initialValue: this.prefilledRangeControl.value
  });

  calculateDays(from: Date, to: Date): number {
    const diffTime = Math.abs(to.getTime() - from.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  isEpochDate(date: Date | null | undefined): boolean {
    if (!date) return false;
    // Check if date is Jan 1, 1970 00:00:00 UTC (epoch)
    const epochTime = new Date(1970, 0, 1).getTime();
    const dateTime = date.getTime();
    // Allow for timezone differences - check if it's within 24 hours of epoch
    return Math.abs(dateTime - epochTime) < 24 * 60 * 60 * 1000;
  }
}
