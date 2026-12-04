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
 * Dialog Configuration Demo
 * Demonstrates dialog modes, scroll strategies, and custom styling
 */
@Component({
  selector: 'app-dialog-config',
  imports: [
    ReactiveFormsModule,
    DatePipe,
    OwlDateTime,
    OwlDateTimeTrigger,
    OwlDateTimeInput
  ],
  template: `
    <div class="demo-container">
      <h2 class="demo-title">💬 Dialog Configuration</h2>
      <p class="demo-description">Dialog modes, scroll strategies, backdrop styling, and custom classes.</p>

      <!-- Popup vs Dialog Mode -->
      <section class="demo-section">
        <h3>📱 Picker Modes: Popup vs Dialog</h3>
        <div class="mode-comparison">
          <div class="mode-card">
            <h4>🔹 Popup Mode (Default)</h4>
            <p class="mode-description">Attaches to the input field and positions itself nearby</p>
            <ul class="feature-list">
              <li>Positioned relative to input</li>
              <li>Transparent backdrop</li>
              <li>Best for desktop forms</li>
              <li>Auto-positioning</li>
            </ul>
            <div class="input-group">
              <label for="popup">Try Popup Mode:</label>
              <input
                id="popup"
                [formControl]="popupDateControl"
                [owlDateTime]="dt1"
                [owlDateTimeTrigger]="dt1"
                placeholder="Choose date">
              <owl-date-time #dt1 [pickerMode]="'popup'" />
              @if (popupDate()) {
                <div class="selected-value">
                  {{ popupDate() | date:'full' }}
                </div>
              }
            </div>
          </div>

          <div class="mode-card">
            <h4>🔹 Dialog Mode</h4>
            <p class="mode-description">Centers in viewport with dark backdrop overlay</p>
            <ul class="feature-list">
              <li>Centered on screen</li>
              <li>Dark backdrop overlay</li>
              <li>Best for mobile apps</li>
              <li>Modal experience</li>
            </ul>
            <div class="input-group">
              <label for="dialog">Try Dialog Mode:</label>
              <input
                id="dialog"
                [formControl]="dialogDateControl"
                [owlDateTime]="dt2"
                [owlDateTimeTrigger]="dt2"
                placeholder="Choose date">
              <owl-date-time #dt2 [pickerMode]="'dialog'" />
              @if (dialogDate()) {
                <div class="selected-value">
                  {{ dialogDate() | date:'full' }}
                </div>
              }
            </div>
          </div>
        </div>
        <pre class="demo-code"><code>&lt;owl-date-time #popupPicker pickerMode="popup" /&gt;
&lt;owl-date-time #dialogPicker pickerMode="dialog" /&gt;

// Or for all the pickers, in the providers
provideOwlDateTime(&#123; pickerMode: 'dialog' &#125;)</code></pre>
      </section>

      <!-- Scroll Strategy Configuration -->
      <section class="demo-section">
        <h3>📜 Scroll Strategy Configuration</h3>
        <p class="hint">Control how the picker behaves when the page is scrolled</p>

        <div class="info-box">
          <strong>The scrollStrategy option</strong>
          <p>The scroll strategy determines what happens when the user scrolls while the popup is open:</p>
          <ul>
            <li><code>block</code> - Prevents scrolling (default)</li>
            <li><code>reposition</code> - Repositions picker on scroll</li>
            <li><code>close</code> - Closes picker on scroll</li>
            <li><code>noop</code> - Does nothing</li>
          </ul>
        </div>

        <div class="config-card">
          <h4>Configuration in main.ts</h4>
          <pre><code>import &#123; inject &#125; from '&#64;angular/core';
import &#123; Overlay &#125; from '&#64;angular/cdk/overlay';
import &#123;
  provideOwlDateTime,
  provideOwlNativeDateTime
&#125; from '&#64;dintecom/ngx-datetime-picker';

// Default configuration: the popup blocks the scroll of the page
bootstrapApplication(App, &#123;
  providers: [
    provideOwlNativeDateTime()
  ]
&#125;);

// Custom scroll strategy of the popups: a factory, inject() works in it
bootstrapApplication(App, &#123;
  providers: [
    provideOwlNativeDateTime(),
    provideOwlDateTime(&#123;
      scrollStrategy: () => inject(Overlay).scrollStrategies.close() // Close on scroll
    &#125;)
  ]
&#125;);

// The dialog mode is a CDK dialog: it takes the scroll strategy
// and the rest of its behavior from the dialog config of the project</code></pre>
        </div>

        <div class="strategy-grid">
          <div class="strategy-card">
            <div class="strategy-header">
              <span class="strategy-icon">🚫</span>
              <h5>Block Strategy</h5>
            </div>
            <p>Prevents page scrolling while picker is open</p>
            <pre><code>overlay
  .scrollStrategies
  .block()</code></pre>
          </div>

          <div class="strategy-card">
            <div class="strategy-header">
              <span class="strategy-icon">🔄</span>
              <h5>Reposition Strategy</h5>
            </div>
            <p>Automatically repositions picker on scroll</p>
            <pre><code>overlay
  .scrollStrategies
  .reposition()</code></pre>
          </div>

          <div class="strategy-card">
            <div class="strategy-header">
              <span class="strategy-icon">❌</span>
              <h5>Close Strategy</h5>
            </div>
            <p>Closes picker when user scrolls</p>
            <pre><code>overlay
  .scrollStrategies
  .close()</code></pre>
          </div>

          <div class="strategy-card">
            <div class="strategy-header">
              <span class="strategy-icon">⭕</span>
              <h5>Noop Strategy</h5>
            </div>
            <p>Does nothing - picker stays in place</p>
            <pre><code>overlay
  .scrollStrategies
  .noop()</code></pre>
          </div>
        </div>
      </section>

      <!-- Custom Backdrop Classes -->
      <section class="demo-section">
        <h3>🎨 Custom Backdrop Styling</h3>
        <p class="hint">Apply custom CSS classes to the backdrop overlay</p>

        <div class="input-group">
          <label for="custom-backdrop">Picker with custom backdrop:</label>
          <input
            id="custom-backdrop"
            [formControl]="customBackdropDateControl"
            [owlDateTime]="dt3"
            [owlDateTimeTrigger]="dt3"
            placeholder="Choose date">
          <owl-date-time
            #dt3
            [pickerMode]="'dialog'"
            [backdropClass]="['custom-backdrop-demo']" />
          @if (customBackdropDate()) {
            <div class="selected-value">
              {{ customBackdropDate() | date:'full' }}
            </div>
          }
        </div>

        <div class="config-card">
          <h4>Backdrop Class Configuration</h4>
          <pre><code>// In component template
&lt;owl-date-time
  #dt1
  [pickerMode]="'dialog'"
  [backdropClass]="['custom-backdrop', 'blur-effect']" /&gt;

// In styles.scss or component styles
.custom-backdrop &#123;
  background-color: rgba(63, 81, 181, 0.8) !important;
  backdrop-filter: blur(8px);
&#125;

.blur-effect &#123;
  animation: fadeIn 0.3s ease;
&#125;

&#64;keyframes fadeIn &#123;
  from &#123; opacity: 0; &#125;
  to &#123; opacity: 1; &#125;
&#125;</code></pre>
        </div>
      </section>

      <!-- Custom Panel Classes -->
      <section class="demo-section">
        <h3>🎭 Custom Panel Styling</h3>
        <p class="hint">Apply custom CSS classes to the picker panel</p>

        <div class="input-group">
          <label for="custom-panel">Picker with custom panel styling:</label>
          <input
            id="custom-panel"
            [formControl]="customPanelDateControl"
            [owlDateTime]="dt4"
            [owlDateTimeTrigger]="dt4"
            placeholder="Choose date">
          <owl-date-time
            #dt4
            [pickerMode]="'dialog'"
            [panelClass]="['custom-panel-demo']" />
          @if (customPanelDate()) {
            <div class="selected-value">
              {{ customPanelDate() | date:'full' }}
            </div>
          }
        </div>

        <div class="config-card">
          <h4>Panel Class Configuration</h4>
          <pre><code>// In component template
&lt;owl-date-time
  #dt1
  [panelClass]="['custom-panel', 'rounded-panel']" /&gt;

// In styles.scss (must be in global styles)
// The class is on the overlay pane: style the surface of the picker,
// .owl-dt-container, so that it animates with the picker
.custom-panel .owl-dt-container &#123;
  border-radius: 16px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
  border: 2px solid #673ab7;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
&#125;

// The parts of the picker that have their own colors
.custom-panel .owl-dt-calendar-control,
.custom-panel .owl-dt-calendar-table .owl-dt-calendar-cell,
.custom-panel .owl-dt-container-buttons &#123;
  color: white;
&#125;

.custom-panel .owl-dt-calendar-table .owl-dt-calendar-cell-selected &#123;
  background-color: white;
  color: #764ba2;
&#125;</code></pre>
        </div>
      </section>

      <!-- Combined Configuration -->
      <section class="demo-section">
        <h3>🎯 Combined Configuration</h3>
        <p class="hint">Dialog mode + custom backdrop + custom panel + time picker</p>

        <div class="input-group">
          <label for="combined">Full custom dialog:</label>
          <input
            id="combined"
            [formControl]="combinedDateControl"
            [owlDateTime]="dt5"
            [owlDateTimeTrigger]="dt5"
            placeholder="Choose date and time">
          <owl-date-time
            #dt5
            [pickerType]="'both'"
            [pickerMode]="'dialog'"
            [hour12Timer]="true"
            [backdropClass]="['custom-backdrop-demo']"
            [panelClass]="['custom-panel-demo']" />
          @if (combinedDate()) {
            <div class="selected-value highlight">
              <strong>Selected:</strong> {{ combinedDate() | date:'full' }}
            </div>
          }
        </div>

        <div class="config-card">
          <h4>Complete Example</h4>
          <pre><code>// Component Template
&lt;input
  [formControl]="dateValue"
  [owlDateTime]="dt1"
  [owlDateTimeTrigger]="dt1"&gt;

&lt;owl-date-time
  #dt1
  [pickerType]="'both'"
  [pickerMode]="'dialog'"
  [hour12Timer]="true"
  [backdropClass]="['custom-backdrop']"
  [panelClass]="['custom-panel']" /&gt;

// Component TypeScript
import &#123; Component &#125; from '&#64;angular/core';
import &#123; FormControl, ReactiveFormsModule &#125; from '&#64;angular/forms';

&#64;Component(&#123;
  selector: 'app-my-component',
  imports: [
    ReactiveFormsModule,
    OwlDateTime,
    OwlDateTimeTrigger,
    OwlDateTimeInput
  ]
&#125;)
export class Example &#123;
  readonly dateValue = new FormControl&lt;Date | null&gt;(null);
&#125;</code></pre>
        </div>
      </section>

      <!-- Best Practices -->
      <section class="demo-section">
        <h3>💡 Best Practices</h3>
        <div class="best-practices-grid">
          <div class="practice-card">
            <div class="practice-icon">📱</div>
            <h4>Mobile Apps</h4>
            <p>Use <strong>dialog mode</strong> for better mobile experience with full-screen overlay</p>
          </div>

          <div class="practice-card">
            <div class="practice-icon">🖥️</div>
            <h4>Desktop Forms</h4>
            <p>Use <strong>popup mode</strong> for forms where picker should be near the input field</p>
          </div>

          <div class="practice-card">
            <div class="practice-icon">🎨</div>
            <h4>Custom Styles</h4>
            <p>Add custom classes in <strong>global styles</strong> (styles.scss) for backdrop/panel</p>
          </div>

          <div class="practice-card">
            <div class="practice-icon">📜</div>
            <h4>Scroll Strategy</h4>
            <p>Use <strong>block</strong> (default) for modals, <strong>close</strong> for better UX in long forms</p>
          </div>

          <div class="practice-card">
            <div class="practice-icon">♿</div>
            <h4>Accessibility</h4>
            <p>Ensure sufficient <strong>contrast</strong> with custom backdrop colors</p>
          </div>

          <div class="practice-card">
            <div class="practice-icon">⚡</div>
            <h4>Performance</h4>
            <p>Avoid heavy CSS animations on backdrop - use simple <strong>fade transitions</strong></p>
          </div>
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
      border-left: 4px solid #673ab7;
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

    h5 {
      margin: 0;
      color: #333;
      font-size: 1rem;
    }

    .hint {
      color: #666;
      font-size: 0.9rem;
      font-style: italic;
      margin-bottom: 1rem;
      padding: 0.5rem;
      background: #fff;
      border-left: 3px solid #673ab7;
      border-radius: 2px;
    }

    .mode-comparison {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1.5rem;
      margin-top: 1rem;
    }

    .mode-card {
      background: white;
      padding: 1.5rem;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }

    .mode-card h4 {
      margin: 0 0 0.5rem 0;
      color: #673ab7;
      font-size: 1.1rem;
    }

    .mode-description {
      color: #666;
      font-size: 0.9rem;
      margin-bottom: 1rem;
    }

    .feature-list {
      margin: 0 0 1.5rem 0;
      padding-left: 1.5rem;
      color: #555;
    }

    .feature-list li {
      margin-bottom: 0.5rem;
      font-size: 0.9rem;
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
      border-color: #673ab7;
    }

    .selected-value {
      padding: 0.75rem;
      background: #f3e5f5;
      border-radius: 4px;
      font-size: 0.9rem;
      color: #4a148c;
      margin-top: 0.5rem;
    }

    .selected-value.highlight {
      background: linear-gradient(135deg, #f3e5f5 0%, #e1bee7 100%);
      font-size: 1rem;
    }

    .info-box {
      background: #ede7f6;
      padding: 1rem;
      border-radius: 4px;
      margin-bottom: 1rem;
      border-left: 4px solid #673ab7;
    }

    .info-box strong {
      color: #4a148c;
      display: block;
      margin-bottom: 0.5rem;
      font-size: 1rem;
    }

    .info-box p {
      margin: 0.5rem 0;
      color: #555;
    }

    .info-box ul {
      margin: 0.75rem 0 0 0;
      padding-left: 1.5rem;
      color: #555;
    }

    .info-box li {
      margin-bottom: 0.5rem;
    }

    /* Inline code: the code blocks in pre have their own style */
    :not(pre) > code {
      background: #e1bee7;
      padding: 0.2rem 0.4rem;
      border-radius: 3px;
      color: #4a148c;
      font-family: 'Courier New', monospace;
      font-size: 0.9rem;
    }

    .config-card {
      background: white;
      padding: 1.25rem;
      border-radius: 8px;
      margin-bottom: 1.5rem;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }

    .config-card h4 {
      margin: 0 0 0.75rem 0;
      color: #673ab7;
      font-size: 1rem;
    }

    .config-card pre {
      margin: 0;
      background: #263238;
      color: #aed581;
      padding: 1rem;
      border-radius: 4px;
      overflow-x: auto;
    }

    .config-card code {
      font-family: 'Courier New', monospace;
      font-size: 0.85rem;
      line-height: 1.6;
      color: #aed581;
      background: transparent;
    }

    .strategy-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1rem;
      margin-top: 1rem;
    }

    .strategy-card {
      background: white;
      padding: 1.25rem;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }

    .strategy-header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
      padding-bottom: 0.75rem;
      border-bottom: 2px solid #673ab7;
    }

    .strategy-icon {
      font-size: 1.5rem;
    }

    .strategy-card p {
      margin: 0 0 0.75rem 0;
      color: #666;
      font-size: 0.9rem;
    }

    .strategy-card pre {
      margin: 0;
      padding: 0.5rem 0.75rem;
      background: #e1bee7;
      border-radius: 3px;
      overflow-x: auto;
    }

    .strategy-card pre code {
      padding: 0;
      color: #4a148c;
      font-size: 0.8rem;
      line-height: 1.5;
    }

    .best-practices-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1rem;
      margin-top: 1rem;
    }

    .practice-card {
      background: white;
      padding: 1.25rem;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      text-align: center;
    }

    .practice-icon {
      font-size: 2rem;
      margin-bottom: 0.75rem;
    }

    .practice-card h4 {
      margin: 0 0 0.5rem 0;
      color: #673ab7;
      font-size: 1rem;
    }

    .practice-card p {
      margin: 0;
      color: #666;
      font-size: 0.85rem;
      line-height: 1.5;
    }

    .practice-card strong {
      color: #4a148c;
    }

    /* Custom demo styles for this component */
    ::ng-deep .custom-backdrop-demo {
      background-color: rgba(103, 58, 183, 0.85) !important;
      backdrop-filter: blur(4px);
      opacity: 0.5 !important;
    }

    /* The class is on the overlay pane, the surface that animates is .owl-dt-container in it */
    ::ng-deep .custom-panel-demo .owl-dt-container {
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(103, 58, 183, 0.3);
      border: 2px solid #9575cd;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
    }

    ::ng-deep .custom-panel-demo .owl-dt-calendar-control,
    ::ng-deep .custom-panel-demo .owl-dt-calendar-table .owl-dt-calendar-cell,
    ::ng-deep .custom-panel-demo .owl-dt-container-buttons {
      color: white;
    }

    ::ng-deep .custom-panel-demo .owl-dt-calendar-table .owl-dt-calendar-header {
      color: rgba(255, 255, 255, 0.7);
    }

    ::ng-deep .custom-panel-demo .owl-dt-calendar-table .owl-dt-calendar-cell-today:not(.owl-dt-calendar-cell-selected) {
      border-color: rgba(255, 255, 255, 0.7);
    }

    ::ng-deep .custom-panel-demo .owl-dt-calendar-table .owl-dt-calendar-cell-selected {
      background-color: white;
      color: #764ba2;
    }

    ::ng-deep .custom-panel-demo .owl-dt-calendar-table .owl-dt-calendar-cell-disabled > .owl-dt-calendar-cell-content:not(.owl-dt-calendar-cell-selected) {
      color: rgba(255, 255, 255, 0.4);
    }

    ::ng-deep .custom-panel-demo .owl-dt-timer-box .owl-dt-timer-input {
      color: white;
      background: transparent;
      border-color: rgba(255, 255, 255, 0.7);
    }
  `]
})
export class DialogConfig {
  readonly popupDateControl = new FormControl<Date | null>(null);
  readonly popupDate = toSignal(this.popupDateControl.valueChanges, {
    initialValue: this.popupDateControl.value
  });
  readonly dialogDateControl = new FormControl<Date | null>(null);
  readonly dialogDate = toSignal(this.dialogDateControl.valueChanges, {
    initialValue: this.dialogDateControl.value
  });
  readonly customBackdropDateControl = new FormControl<Date | null>(null);
  readonly customBackdropDate = toSignal(this.customBackdropDateControl.valueChanges, {
    initialValue: this.customBackdropDateControl.value
  });
  readonly customPanelDateControl = new FormControl<Date | null>(null);
  readonly customPanelDate = toSignal(this.customPanelDateControl.valueChanges, {
    initialValue: this.customPanelDateControl.value
  });
  readonly combinedDateControl = new FormControl<Date | null>(null);
  readonly combinedDate = toSignal(this.combinedDateControl.valueChanges, {
    initialValue: this.combinedDateControl.value
  });
}
