import { Overlay } from '@angular/cdk/overlay';
import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
    NgxDateTime,
    NgxDateTimeInput,
    NgxDateTimeTrigger,
} from '../../../projects/picker/src/public-api';
import { Code, html, scss, ts } from '../code';
import { controlValue } from '../control-value';

const CODE = {
    popupAndDialog: [
        html`
            <!-- 'popup' is the default -->
            <ngx-date-time #picker pickerMode="dialog" />
        `,
        ts`// Or for all the pickers, in the providers
provideNgxDateTime({ pickerMode: 'dialog' })`,
    ],
    scrollStrategy: [
        ts`// block() (the default of the popup), reposition(), close(), noop()
readonly reposition = inject(Overlay).scrollStrategies.reposition();`,
        html`
            <ngx-date-time #picker [scrollStrategy]="reposition" />
        `,
        ts`// Or for all the popups: a factory, inject() works in it
provideNgxDateTime({
  scrollStrategy: () => inject(Overlay).scrollStrategies.close()
})`,
    ],
    // The styles of the example are in src/styles.scss
    backdropAndPanelClasses: [
        html`
            <ngx-date-time
                #picker
                pickerMode="dialog"
                backdropClass="custom-backdrop"
                panelClass="custom-panel"
            />
        `,
        scss`// In the global styles: the backdrop and the pane are not in the view of the component
.custom-backdrop {
  background-color: rgba(103, 58, 183, 0.5);
  backdrop-filter: blur(4px);
}

.custom-panel .ngx-dt-container {
  border-radius: 12px;
  border: 2px solid #9575cd;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

// The parts of the picker that have their own colors
.custom-panel .ngx-dt-calendar-control,
.custom-panel .ngx-dt-calendar-cell,
.custom-panel .ngx-dt-timer-hour12,
.custom-panel .ngx-dt-container-buttons {
  color: white;
}

.custom-panel .ngx-dt-calendar-header {
  color: rgba(255, 255, 255, 0.7);
}

.custom-panel .ngx-dt-calendar-cell-selected {
  background-color: white;
  color: #764ba2;
}

.custom-panel .ngx-dt-calendar-cell-disabled > .ngx-dt-calendar-cell-content:not(.ngx-dt-calendar-cell-selected) {
  color: rgba(255, 255, 255, 0.4);
}

.custom-panel .ngx-dt-timer-input {
  color: white;
  background: transparent;
  border-color: rgba(255, 255, 255, 0.7);
}`,
    ],
};

@Component({
    selector: 'app-picker-modes',
    imports: [
        Code,
        ReactiveFormsModule,
        DatePipe,
        NgxDateTime,
        NgxDateTimeTrigger,
        NgxDateTimeInput,
        RouterLink,
    ],
    template: `
        <div class="demo-container">
            <h2 class="demo-title">🎈 Picker Modes</h2>
            <p class="demo-description">
                The picker opens as a popup at the input or as a dialog in the middle of the screen.
                A picker that is always on the page is on the
                <a routerLink="/inline-picker">Inline Picker</a>
                tab.
            </p>

            <section class="demo-section">
                <h3>💬 Popup and Dialog</h3>
                <div class="mode-cards">
                    <div class="mode-card">
                        <h4>Popup (default)</h4>
                        <ul>
                            <li>Opens at the input, below or above it</li>
                            <li>Transparent backdrop</li>
                            <li>Fits forms on a large screen</li>
                        </ul>
                        <div class="input-group">
                            <label for="popup">Popup picker:</label>
                            <input
                                id="popup"
                                [formControl]="popupDateControl"
                                [ngxDateTime]="dt1"
                                [ngxDateTimeTrigger]="dt1"
                                placeholder="Click to open popup"
                            />
                            <ngx-date-time #dt1 />
                            @if (popupDate()) {
                                <div class="selected-value">{{ popupDate() | date: 'full' }}</div>
                            }
                        </div>
                    </div>
                    <div class="mode-card">
                        <h4>Dialog</h4>
                        <ul>
                            <li>Opens in the middle of the screen</li>
                            <li>Dark backdrop, a CDK dialog</li>
                            <li>Fits small screens</li>
                        </ul>
                        <div class="input-group">
                            <label for="dialog">Dialog picker:</label>
                            <input
                                id="dialog"
                                [formControl]="dialogDateControl"
                                [ngxDateTime]="dt2"
                                [ngxDateTimeTrigger]="dt2"
                                placeholder="Click to open dialog"
                            />
                            <ngx-date-time #dt2 pickerMode="dialog" />
                            @if (dialogDate()) {
                                <div class="selected-value">{{ dialogDate() | date: 'full' }}</div>
                            }
                        </div>
                    </div>
                </div>
                <app-code [code]="code.popupAndDialog" />
            </section>

            <section class="demo-section">
                <h3>📜 Scroll Strategy</h3>
                <p class="hint">
                    What the open picker does when the page scrolls. The popup blocks the scroll by
                    default, the dialog takes the strategy of the dialog config of the project,
                    <code>DEFAULT_DIALOG_CONFIG</code>
                    . The
                    <code>scrollStrategy</code>
                    input sets it for both. The popup is in the top layer of the browser, as the
                    overlays of Angular Material: it is above any
                    <code>z-index</code>
                    of the page, the sticky tabs of this demo too.
                </p>
                <div class="input-group">
                    <label for="reposition">
                        A popup that follows its input when the page scrolls:
                    </label>
                    <input
                        id="reposition"
                        [formControl]="repositionDateControl"
                        [ngxDateTime]="dt3"
                        [ngxDateTimeTrigger]="dt3"
                        placeholder="Open and scroll the page"
                    />
                    <ngx-date-time #dt3 [scrollStrategy]="reposition" />
                </div>
                <app-code [code]="code.scrollStrategy" />
            </section>

            <section class="demo-section">
                <h3>🎨 Backdrop and Panel Classes</h3>
                <p class="hint">
                    <code>backdropClass</code>
                    is on the backdrop,
                    <code>panelClass</code>
                    on the overlay pane, in the popup and in the dialog alike. The surface of the
                    picker is
                    <code>.ngx-dt-container</code>
                    in the pane: style it, so that it plays the animations of the picker.
                </p>
                <div class="input-group">
                    <label for="styled">Styled dialog:</label>
                    <input
                        id="styled"
                        [formControl]="styledDateControl"
                        [ngxDateTime]="dt4"
                        [ngxDateTimeTrigger]="dt4"
                        placeholder="Click to see custom styling"
                    />
                    <ngx-date-time
                        #dt4
                        pickerMode="dialog"
                        backdropClass="custom-backdrop"
                        panelClass="custom-panel"
                    />
                    @if (styledDate()) {
                        <div class="selected-value">{{ styledDate() | date: 'full' }}</div>
                    }
                </div>
                <app-code [code]="code.backdropAndPanelClasses" />
            </section>

            <section class="demo-section">
                <h3>📊 Mode Comparison</h3>
                <div class="demo-table-scroll">
                    <table class="demo-table">
                        <thead>
                            <tr>
                                <td></td>
                                <th scope="col">Popup</th>
                                <th scope="col">Dialog</th>
                                <th scope="col">Inline</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <th scope="row">Shown</th>
                                <td>On open</td>
                                <td>On open</td>
                                <td>Always</td>
                            </tr>
                            <tr>
                                <th scope="row">Position</th>
                                <td>At the input</td>
                                <td>Middle of the screen</td>
                                <td>In the page</td>
                            </tr>
                            <tr>
                                <th scope="row">Backdrop</th>
                                <td>Transparent</td>
                                <td>Dark</td>
                                <td>None</td>
                            </tr>
                            <tr>
                                <th scope="row">Markup</th>
                                <td><code>ngx-date-time</code></td>
                                <td><code>ngx-date-time pickerMode="dialog"</code></td>
                                <td><code>ngx-date-time-inline</code></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    `,
    styles: `
        :host {
            --demo-width: 1000px;
            --demo-accent: #00bcd4;
            --demo-tint: #e0f7fa;
            --demo-ink: #006064;
        }

        h4 {
            margin: 0 0 0.5rem;
            color: #00838f;
        }

        .mode-cards {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
            gap: 1.5rem;
        }

        .mode-card {
            padding: 1rem;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
        }

        .mode-card ul {
            margin: 0 0 1rem;
            padding-left: 1.25rem;
            color: #555;
            font-size: 0.9rem;
        }
    `,
})
export class PickerModes {
    protected readonly code = CODE;

    /** The scroll strategy of one popup: the popup follows its input */
    protected readonly reposition = inject(Overlay).scrollStrategies.reposition();

    protected readonly popupDateControl = new FormControl<Date | null>(null);
    protected readonly popupDate = controlValue(this.popupDateControl);
    protected readonly dialogDateControl = new FormControl<Date | null>(null);
    protected readonly dialogDate = controlValue(this.dialogDateControl);
    protected readonly repositionDateControl = new FormControl<Date | null>(null);
    protected readonly styledDateControl = new FormControl<Date | null>(null);
    protected readonly styledDate = controlValue(this.styledDateControl);
}
