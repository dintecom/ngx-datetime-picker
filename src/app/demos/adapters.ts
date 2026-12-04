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
 * Date Adapters Demo
 * Demonstrates different date adapters and custom format configurations
 */
@Component({
  selector: 'app-adapters',
  imports: [
    ReactiveFormsModule,
    DatePipe,
    OwlDateTime,
    OwlDateTimeTrigger,
    OwlDateTimeInput
  ],
  template: `
    <div class="demo-container">
      <h2 class="demo-title">🔄 Date Adapters & Formats</h2>
      <p class="demo-description">Work with different date implementations and custom formats.</p>

      <!-- Native Date Adapter -->
      <section class="demo-section">
        <h3>📅 Native Date Adapter (Default)</h3>
        <p class="hint">Uses JavaScript's native Date object - recommended for most applications</p>
        <div class="input-group">
          <label for="native-date">Select date using Native Date:</label>
          <input
            id="native-date"
            [formControl]="nativeDateControl"
            [owlDateTime]="dt1"
            [owlDateTimeTrigger]="dt1"
            placeholder="Choose date">
          <owl-date-time #dt1 />
          @if (nativeDate()) {
            <div class="result-card">
              <h4>Native Date Object Details</h4>
              <div class="detail-grid">
                <div class="detail-item">
                  <span class="detail-label">Full Date:</span>
                  <span class="detail-value">{{ nativeDate() | date:'full' }}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">ISO String:</span>
                  <span class="detail-value">{{ nativeDate()?.toISOString() }}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">Timestamp:</span>
                  <span class="detail-value">{{ nativeDate()?.getTime() }} ms</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">Type:</span>
                  <span class="detail-value code-badge">Date</span>
                </div>
              </div>
            </div>
          }
        </div>
        <pre class="demo-code"><code>// The value is a Date
bootstrapApplication(App, &#123;
  providers: [provideOwlNativeDateTime()]
&#125;);

&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [formControl]="date"&gt;
&lt;owl-date-time #picker /&gt;</code></pre>
      </section>

      <!-- Unix Timestamp Adapter -->
      <section class="demo-section">
        <h3>⏱️ Unix Timestamp Adapter</h3>
        <p class="hint">Works with Unix timestamps (milliseconds since epoch) - useful for APIs</p>
        <div class="info-box">
          <strong>⚠️ Configuration Note:</strong> To use Unix Timestamp adapter, configure in <code>main.ts</code>:
          <pre><code>import &#123; provideOwlUnixTimestampDateTime &#125; from '&#64;dintecom/ngx-datetime-picker';

bootstrapApplication(App, &#123;
  providers: [
    provideOwlUnixTimestampDateTime(), // Instead of provideOwlNativeDateTime()
  ]
&#125;);</code></pre>
        </div>
        <div class="input-group">
          <label for="timestamp">Unix timestamp example:</label>
          <input
            id="timestamp"
            [formControl]="timestampDateControl"
            [owlDateTime]="dt2"
            [owlDateTimeTrigger]="dt2"
            placeholder="Choose date">
          <owl-date-time #dt2 />
          @if (timestampDate()) {
            <div class="result-card">
              <h4>Timestamp Details</h4>
              <div class="detail-grid">
                <div class="detail-item">
                  <span class="detail-label">Timestamp:</span>
                  <span class="detail-value">{{ timestampDate()?.getTime() }}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">Date:</span>
                  <span class="detail-value">{{ timestampDate() | date:'full' }}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">Seconds:</span>
                  <span class="detail-value">{{ (timestampDate()?.getTime() || 0) / 1000 }}</span>
                </div>
              </div>
            </div>
          }
        </div>
      </section>

      <!-- Custom Format Configuration -->
      <section class="demo-section">
        <h3>🎨 Custom Date Formats</h3>
        <p class="hint">Change only the formats you need, the others stay the default ones of the adapter</p>
        <div class="info-box">
          <strong>Custom Format Configuration:</strong>
          <pre><code>import &#123;
  provideOwlNativeDateTime,
  OwlNativeDateTimeFormats
&#125; from '&#64;dintecom/ngx-datetime-picker';

// The formats of the native adapter are Intl.DateTimeFormatOptions
const customFormats: Partial&lt;OwlNativeDateTimeFormats&gt; = &#123;
  fullPickerInput: &#123; year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' &#125;,
  datePickerInput: &#123; year: 'numeric', month: 'short', day: 'numeric' &#125;
&#125;;

bootstrapApplication(App, &#123;
  providers: [
    provideOwlNativeDateTime(customFormats)
  ]
&#125;);</code></pre>
          <p>Each adapter has its own type of the formats: <code>OwlNativeDateTimeFormats</code>,
            <code>OwlUnixTimestampDateTimeFormats</code>. An adapter of another package gives its own.</p>
        </div>
      </section>

      <!-- Format Comparison -->
      <section class="demo-section">
        <h3>🔍 Format Comparison</h3>
        <p class="hint">See how the same date appears in different formats</p>
        <div class="input-group">
          <label for="format-test">Select a date to see different formats:</label>
          <input
            id="format-test"
            [formControl]="formatTestDateControl"
            [owlDateTime]="dt3"
            [owlDateTimeTrigger]="dt3"
            placeholder="Choose date">
          <owl-date-time #dt3 [pickerType]="'both'" [showSecondsTimer]="true" />
        </div>
        @if (formatTestDate()) {
          <div class="format-comparison">
            <div class="format-group">
              <h4>Standard Angular Formats</h4>
              <div class="format-card">
                <span class="format-name">short:</span>
                <span class="format-result">{{ formatTestDate() | date:'short' }}</span>
              </div>
              <div class="format-card">
                <span class="format-name">medium:</span>
                <span class="format-result">{{ formatTestDate() | date:'medium' }}</span>
              </div>
              <div class="format-card">
                <span class="format-name">long:</span>
                <span class="format-result">{{ formatTestDate() | date:'long' }}</span>
              </div>
              <div class="format-card">
                <span class="format-name">full:</span>
                <span class="format-result">{{ formatTestDate() | date:'full' }}</span>
              </div>
            </div>

            <div class="format-group">
              <h4>Custom Patterns</h4>
              <div class="format-card">
                <span class="format-name">dd/MM/yyyy:</span>
                <span class="format-result">{{ formatTestDate() | date:'dd/MM/yyyy' }}</span>
              </div>
              <div class="format-card">
                <span class="format-name">MM-dd-yyyy HH:mm:</span>
                <span class="format-result">{{ formatTestDate() | date:'MM-dd-yyyy HH:mm' }}</span>
              </div>
              <div class="format-card">
                <span class="format-name">EEEE, MMMM d, y:</span>
                <span class="format-result">{{ formatTestDate() | date:'EEEE, MMMM d, y' }}</span>
              </div>
              <div class="format-card">
                <span class="format-name">HH:mm:ss:</span>
                <span class="format-result">{{ formatTestDate() | date:'HH:mm:ss' }}</span>
              </div>
              <div class="format-card">
                <span class="format-name">h:mm a:</span>
                <span class="format-result">{{ formatTestDate() | date:'h:mm a' }}</span>
              </div>
            </div>

            <div class="format-group">
              <h4>Technical Formats</h4>
              <div class="format-card">
                <span class="format-name">ISO 8601:</span>
                <span class="format-result code-text">{{ formatTestDate()?.toISOString() }}</span>
              </div>
              <div class="format-card">
                <span class="format-name">Unix Timestamp:</span>
                <span class="format-result code-text">{{ formatTestDate()?.getTime() }}</span>
              </div>
              <div class="format-card">
                <span class="format-name">UTC String:</span>
                <span class="format-result code-text">{{ formatTestDate()?.toUTCString() }}</span>
              </div>
            </div>
          </div>
        }
      </section>

      <!-- Side-by-Side Comparison -->
      <section class="demo-section">
        <h3>⚖️ Adapter Comparison</h3>
        <div class="comparison-table">
          <div class="table-header">
            <div class="table-cell">Feature</div>
            <div class="table-cell">Native Date</div>
            <div class="table-cell">Unix Timestamp</div>
          </div>
          <div class="table-row">
            <div class="table-cell"><strong>Data Type</strong></div>
            <div class="table-cell">JavaScript Date object</div>
            <div class="table-cell">Number (milliseconds)</div>
          </div>
          <div class="table-row">
            <div class="table-cell"><strong>Import</strong></div>
            <div class="table-cell"><code>provideOwlNativeDateTime()</code></div>
            <div class="table-cell"><code>provideOwlUnixTimestampDateTime()</code></div>
          </div>
          <div class="table-row">
            <div class="table-cell"><strong>Best For</strong></div>
            <div class="table-cell">General use, UI display</div>
            <div class="table-cell">APIs, databases, storage</div>
          </div>
          <div class="table-row">
            <div class="table-cell"><strong>Timezone Support</strong></div>
            <div class="table-cell">Built-in timezone info</div>
            <div class="table-cell">UTC only (timestamp)</div>
          </div>
          <div class="table-row">
            <div class="table-cell"><strong>Storage Size</strong></div>
            <div class="table-cell">~8 bytes</div>
            <div class="table-cell">8 bytes (number)</div>
          </div>
          <div class="table-row">
            <div class="table-cell"><strong>JSON Serialization</strong></div>
            <div class="table-cell">ISO string</div>
            <div class="table-cell">Number</div>
          </div>
          <div class="table-row">
            <div class="table-cell"><strong>Performance</strong></div>
            <div class="table-cell">Standard</div>
            <div class="table-cell">Slightly faster</div>
          </div>
          <div class="table-row">
            <div class="table-cell"><strong>Custom Formats</strong></div>
            <div class="table-cell">✅ Full support</div>
            <div class="table-cell">✅ Full support</div>
          </div>
        </div>
      </section>

      <!-- Format Option Reference -->
      <section class="demo-section">
        <h3>📖 Format Option Reference</h3>
        <p class="hint">A format of the pre-made adapters is an <code>Intl.DateTimeFormatOptions</code> object:
          the locale puts its parts in order and gives the separators</p>
        <div class="token-grid">
          <div class="token-category">
            <h4>Date Options</h4>
            <div class="token-list">
              <div class="token-item">
                <code>year: 'numeric' | '2-digit'</code>
                <span>2026 or 26</span>
              </div>
              <div class="token-item">
                <code>month: 'numeric' | '2-digit'</code>
                <span>2 or 02</span>
              </div>
              <div class="token-item">
                <code>month: 'short' | 'long'</code>
                <span>Feb or February</span>
              </div>
              <div class="token-item">
                <code>day: 'numeric' | '2-digit'</code>
                <span>3 or 03</span>
              </div>
              <div class="token-item">
                <code>weekday: 'short' | 'long'</code>
                <span>Mon or Monday</span>
              </div>
            </div>
          </div>
          <div class="token-category">
            <h4>Time Options</h4>
            <div class="token-list">
              <div class="token-item">
                <code>hour: 'numeric' | '2-digit'</code>
                <span>9 or 09</span>
              </div>
              <div class="token-item">
                <code>minute: 'numeric' | '2-digit'</code>
                <span>5 or 05</span>
              </div>
              <div class="token-item">
                <code>second: 'numeric' | '2-digit'</code>
                <span>7 or 07</span>
              </div>
              <div class="token-item">
                <code>hour12: true | false</code>
                <span>12-hour or 24-hour clock</span>
              </div>
              <div class="token-item">
                <code>hourCycle: 'h23' | 'h12'</code>
                <span>The clock, when the locale default does not fit</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Configuration Examples -->
      <section class="demo-section">
        <h3>💡 Configuration Examples</h3>

        <div class="config-example">
          <h4>Example 1: Two-digit day and month</h4>
          <pre><code>provideOwlNativeDateTime(&#123;
  fullPickerInput: &#123;
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit'
  &#125;,
  datePickerInput: &#123; year: 'numeric', month: '2-digit', day: '2-digit' &#125;
&#125;)</code></pre>
        </div>

        <div class="config-example">
          <h4>Example 2: 12-hour time with seconds</h4>
          <pre><code>provideOwlNativeDateTime(&#123;
  timePickerInput: &#123;
    hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true
  &#125;
&#125;)</code></pre>
        </div>

        <div class="config-example">
          <h4>Example 3: Long month names in the calendar header</h4>
          <pre><code>provideOwlNativeDateTime(&#123;
  monthYearLabel: &#123; year: 'numeric', month: 'long' &#125;
&#125;)</code></pre>
        </div>

        <div class="config-example">
          <h4>Example 4: Month and year pickers (yearOnly, multiyearOnly)</h4>
          <pre><code>provideOwlNativeDateTime(&#123;
  monthPickerInput: &#123; year: 'numeric', month: 'long' &#125;,  // September 2026
  yearPickerInput: &#123; year: 'numeric' &#125;                  // 2026, the default
&#125;)</code></pre>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .demo-container {
      padding: 2rem;
      max-width: 1200px;
      margin: 0 auto;
    }

    .demo-section {
      margin-bottom: 2.5rem;
      padding: 1.5rem;
      background: #f8f9fa;
      border-radius: 8px;
      border-left: 4px solid #00bcd4;
    }

    h3 {
      margin-top: 0;
      color: #333;
      font-size: 1.3rem;
    }

    h4 {
      color: #555;
      font-size: 1.1rem;
      margin-top: 1rem;
      margin-bottom: 0.75rem;
    }

    .hint {
      color: #666;
      font-size: 0.9rem;
      font-style: italic;
      margin-bottom: 1rem;
      padding: 0.5rem;
      background: #fff;
      border-left: 3px solid #00bcd4;
      border-radius: 2px;
    }

    .info-box {
      background: #e1f5fe;
      padding: 1rem;
      border-radius: 4px;
      margin-bottom: 1rem;
      border-left: 4px solid #0288d1;
    }

    .info-box strong {
      color: #01579b;
      display: block;
      margin-bottom: 0.5rem;
    }

    .info-box pre {
      margin: 0.5rem 0 0 0;
      background: #263238;
      color: #aed581;
      padding: 1rem;
      border-radius: 4px;
      overflow-x: auto;
    }

    .info-box code {
      font-family: 'Courier New', monospace;
      font-size: 0.85rem;
      line-height: 1.6;
    }

    /* Inline code: the code blocks in pre have their own style */
    :not(pre) > code {
      background: #e3f2fd;
      padding: 0.2rem 0.4rem;
      border-radius: 3px;
      color: #0277bd;
      font-family: 'Courier New', monospace;
      font-size: 0.9rem;
    }

    .input-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-bottom: 1rem;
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
      border-color: #00bcd4;
    }

    .result-card {
      background: white;
      padding: 1.25rem;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      margin-top: 1rem;
    }

    .result-card h4 {
      margin: 0 0 1rem 0;
      color: #00bcd4;
      font-size: 1rem;
      padding-bottom: 0.5rem;
      border-bottom: 2px solid #00bcd4;
    }

    .detail-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
    }

    .detail-item {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .detail-label {
      font-size: 0.85rem;
      font-weight: 600;
      color: #666;
      text-transform: uppercase;
    }

    .detail-value {
      color: #333;
      word-break: break-all;
    }

    .code-badge {
      display: inline-block;
      background: #00bcd4;
      color: white;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.85rem;
      font-weight: 600;
    }

    .format-comparison {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1.5rem;
      margin-top: 1rem;
    }

    .format-group {
      background: white;
      padding: 1.25rem;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }

    .format-group h4 {
      margin: 0 0 1rem 0;
      color: #00bcd4;
      font-size: 1rem;
      padding-bottom: 0.5rem;
      border-bottom: 2px solid #00bcd4;
    }

    .format-card {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.75rem;
      margin-bottom: 0.5rem;
      background: #f5f5f5;
      border-radius: 4px;
      gap: 1rem;
    }

    .format-card:last-child {
      margin-bottom: 0;
    }

    .format-name {
      font-weight: 600;
      color: #555;
      font-family: 'Courier New', monospace;
      white-space: nowrap;
    }

    .format-result {
      color: #333;
      text-align: right;
      word-break: break-word;
    }

    .code-text {
      font-family: 'Courier New', monospace;
      font-size: 0.85rem;
      color: #0277bd;
    }

    .comparison-table {
      background: white;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }

    .table-header {
      display: grid;
      grid-template-columns: 200px 1fr 1fr;
      background: #00bcd4;
      color: white;
      font-weight: 600;
    }

    .table-row {
      display: grid;
      grid-template-columns: 200px 1fr 1fr;
      border-bottom: 1px solid #e0e0e0;
    }

    .table-row:last-child {
      border-bottom: none;
    }

    .table-row:nth-child(even) {
      background: #f5f5f5;
    }

    .table-cell {
      padding: 1rem;
      border-right: 1px solid #e0e0e0;
    }

    .table-cell:last-child {
      border-right: none;
    }

    .table-header .table-cell {
      border-right-color: rgba(255, 255, 255, 0.3);
    }

    @media (max-width: 768px) {
      .table-header,
      .table-row {
        grid-template-columns: 1fr;
      }

      .table-cell {
        border-right: none;
        border-bottom: 1px solid #e0e0e0;
      }

      .table-cell:last-child {
        border-bottom: none;
      }
    }

    .token-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1.5rem;
    }

    .token-category {
      background: white;
      padding: 1.25rem;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }

    .token-category h4 {
      margin: 0 0 1rem 0;
      color: #00bcd4;
      font-size: 1rem;
      padding-bottom: 0.5rem;
      border-bottom: 2px solid #00bcd4;
    }

    .token-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .token-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.5rem;
      background: #f5f5f5;
      border-radius: 4px;
    }

    .token-item code {
      background: #00bcd4;
      color: white;
      font-weight: 600;
      padding: 0.25rem 0.5rem;
    }

    .token-item span {
      color: #666;
      font-size: 0.9rem;
    }

    .config-example {
      background: white;
      padding: 1.25rem;
      border-radius: 8px;
      margin-bottom: 1.5rem;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }

    .config-example h4 {
      margin: 0 0 0.75rem 0;
      color: #00bcd4;
      font-size: 1rem;
    }

    .config-example pre {
      margin: 0;
      background: #263238;
      color: #aed581;
      padding: 1rem;
      border-radius: 4px;
      overflow-x: auto;
    }

    .config-example code {
      font-family: 'Courier New', monospace;
      font-size: 0.85rem;
      line-height: 1.6;
      color: #aed581;
      background: transparent;
    }
  `]
})
export class Adapters {
  readonly nativeDateControl = new FormControl<Date | null>(null);
  readonly nativeDate = toSignal(this.nativeDateControl.valueChanges, {
    initialValue: this.nativeDateControl.value
  });
  readonly timestampDateControl = new FormControl<Date | null>(null);
  readonly timestampDate = toSignal(this.timestampDateControl.valueChanges, {
    initialValue: this.timestampDateControl.value
  });
  readonly formatTestDateControl = new FormControl<Date | null>(new Date());
  readonly formatTestDate = toSignal(this.formatTestDateControl.valueChanges, {
    initialValue: this.formatTestDateControl.value
  });
}
