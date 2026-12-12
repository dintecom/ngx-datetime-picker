import { Dir } from '@angular/cdk/bidi';
import { DatePipe } from '@angular/common';
import { Component, Directive, Injectable, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
    NGX_DATE_TIME_LOCALE,
    NgxDateTime,
    NgxDateTimeInput,
    NgxDateTimeIntl,
    NgxDateTimeTrigger,
    provideNgxNativeDateAdapter,
} from '../../../projects/picker/src/public-api';
import { Code, html, ts } from '../code';
import { controlValue } from '../control-value';
import { ARABIC_LABELS, FRENCH_LABELS, GERMAN_LABELS, SPANISH_LABELS } from './locales';

@Injectable()
export class FrenchIntl extends NgxDateTimeIntl {
    override readonly labels = signal(FRENCH_LABELS);
}

@Injectable()
export class GermanIntl extends NgxDateTimeIntl {
    override readonly labels = signal(GERMAN_LABELS);
}

@Injectable()
export class SpanishIntl extends NgxDateTimeIntl {
    override readonly labels = signal(SPANISH_LABELS);
}

@Injectable()
export class ArabicIntl extends NgxDateTimeIntl {
    override readonly labels = signal(ARABIC_LABELS);
}

/** The inputs of a wrapper: it takes the form control of the page */
@Directive()
abstract class LocalePicker<T> {
    readonly control = input.required<FormControl<T>>();
    readonly placeholder = input('');
    /** The id of the input, for its label */
    readonly inputId = input<string>();
}

const WRAPPER_IMPORTS = [ReactiveFormsModule, NgxDateTime, NgxDateTimeTrigger, NgxDateTimeInput];

const WRAPPER_TEMPLATE = `
  <input
    [id]="inputId()"
    [formControl]="control()"
    [ngxDateTime]="dt"
    [ngxDateTimeTrigger]="dt"
    [placeholder]="placeholder()">
  <ngx-date-time #dt />
`;

/** The input of a wrapper is as wide as the inputs of the page, which gives it its look */
const WRAPPER_STYLES = `
  :host {
    display: block;
  }

  input {
    display: block;
    box-sizing: border-box;
    width: 100%;
  }
`;

@Component({
    selector: 'app-french-picker',
    imports: WRAPPER_IMPORTS,
    providers: [
        provideNgxNativeDateAdapter(),
        { provide: NgxDateTimeIntl, useClass: FrenchIntl },
        { provide: NGX_DATE_TIME_LOCALE, useValue: 'fr' },
    ],
    template: WRAPPER_TEMPLATE,
    styles: WRAPPER_STYLES,
})
export class FrenchPicker extends LocalePicker<Date | null> {}

@Component({
    selector: 'app-german-picker',
    imports: WRAPPER_IMPORTS,
    providers: [
        provideNgxNativeDateAdapter(),
        { provide: NgxDateTimeIntl, useClass: GermanIntl },
        { provide: NGX_DATE_TIME_LOCALE, useValue: 'de' },
    ],
    template: WRAPPER_TEMPLATE,
    styles: WRAPPER_STYLES,
})
export class GermanPicker extends LocalePicker<Date | null> {}

@Component({
    selector: 'app-spanish-picker',
    imports: WRAPPER_IMPORTS,
    providers: [
        provideNgxNativeDateAdapter(),
        { provide: NgxDateTimeIntl, useClass: SpanishIntl },
        { provide: NGX_DATE_TIME_LOCALE, useValue: 'es' },
    ],
    template: WRAPPER_TEMPLATE,
    styles: WRAPPER_STYLES,
})
export class SpanishPicker extends LocalePicker<Date | null> {}

@Component({
    selector: 'app-arabic-picker',
    imports: [...WRAPPER_IMPORTS, Dir],
    providers: [
        provideNgxNativeDateAdapter(),
        { provide: NgxDateTimeIntl, useClass: ArabicIntl },
        { provide: NGX_DATE_TIME_LOCALE, useValue: 'ar' },
    ],
    template: `
        <!-- Dir gives the direction to the picker: its popup is right to left too -->
        <div dir="rtl">
            <input
                [id]="inputId()"
                [formControl]="control()"
                selectMode="range"
                [ngxDateTime]="dt"
                [ngxDateTimeTrigger]="dt"
                [placeholder]="placeholder()"
            />
            <ngx-date-time #dt />
        </div>
    `,
    styles: WRAPPER_STYLES,
})
export class ArabicPicker extends LocalePicker<(Date | null)[]> {}

const CODE = {
    frenchPicker: html`
        <app-french-picker [control]="frenchDate" />
    `,
    arabicPicker: html`
        <!-- The providers of the wrapper: NGX_DATE_TIME_LOCALE 'ar', ArabicIntl -->
        <!-- Its imports: Dir of '@angular/cdk/bidi', the popup takes the direction -->
        <div dir="rtl">
            <input
                [ngxDateTime]="picker"
                [ngxDateTimeTrigger]="picker"
                selectMode="range"
                [formControl]="control()"
            />
            <ngx-date-time #picker />
        </div>
    `,
    wrapperComponent: ts`import { Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  NgxDateTime,
  NgxDateTimeTrigger,
  NgxDateTimeInput,
  NgxDateTimeIntl,
  NGX_DATE_TIME_LOCALE,
  provideNgxNativeDateAdapter     // Works in the providers of a component too
} from '@dintecom/ngx-datetime-picker';

@Component({
  selector: 'app-french-picker',
  imports: [
    ReactiveFormsModule,
    NgxDateTime,
    NgxDateTimeTrigger,
    NgxDateTimeInput
  ],
  providers: [
    // The adapter on the level of the component
    provideNgxNativeDateAdapter(),
    // Override with locale-specific configuration
    { provide: NgxDateTimeIntl, useClass: FrenchIntl },
    { provide: NGX_DATE_TIME_LOCALE, useValue: 'fr' }
  ],
  template: \`
    <input
      [formControl]="control()"
      [ngxDateTime]="dt"
      [ngxDateTimeTrigger]="dt"
      [placeholder]="placeholder()">
    <ngx-date-time #dt />
  \`
})
export class FrenchPicker {
  readonly control = input.required<FormControl<Date | null>>();
  readonly placeholder = input('');
}`,
    wrapperUsage: html`
        <!-- French Picker -->
        <app-french-picker [control]="frenchDate" placeholder="Choisir une date" />

        <!-- German Picker -->
        <app-german-picker [control]="germanDate" placeholder="Datum wählen" />

        <!-- Multiple pickers, different locales, same page! -->
    `,
};

@Component({
    selector: 'app-lazy-locale-providers',
    imports: [
        Code,
        ReactiveFormsModule,
        DatePipe,
        NgxDateTime,
        NgxDateTimeTrigger,
        NgxDateTimeInput,
        FrenchPicker,
        GermanPicker,
        SpanishPicker,
        ArabicPicker,
        RouterLink,
    ],
    template: `
        <div class="demo-container boxed-hints">
            <h2 class="demo-title">🗺️ Locale per Component</h2>
            <p class="demo-description">
                Provide locale-specific configuration using wrapper components with their own
                providers. Multiple pickers can use different locales on the same page!
            </p>

            <section class="info-banner">
                <div class="banner-icon" aria-hidden="true">💡</div>
                <div class="banner-content">
                    <h3>Component-Level Providers Pattern</h3>
                    <p>
                        Each picker below is wrapped in a component with its own locale providers.
                        This Angular pattern allows you to:
                    </p>
                    <ul>
                        <li>Isolate configuration per picker instance</li>
                        <li>Use multiple locales on the same page</li>
                        <li>Avoid global state and provider conflicts</li>
                        <li>Create reusable locale-specific components</li>
                        <li>
                            Load a locale with its route: the providers of a route work the same way
                        </li>
                    </ul>
                </div>
            </section>

            <section class="demo-section">
                <h3>🌍 Multiple Pickers - Different Locales</h3>
                <p class="hint">Each picker is a wrapper component with its own providers</p>

                <div class="pickers-grid">
                    <div class="picker-card">
                        <div class="picker-header">
                            <span class="flag" aria-hidden="true">🇺🇸</span>
                            <h4>English (Default)</h4>
                        </div>
                        <div class="input-group">
                            <label for="lazy-english-date">Select date:</label>
                            <input
                                id="lazy-english-date"
                                [formControl]="englishDateControl"
                                [ngxDateTime]="dtEnglish"
                                [ngxDateTimeTrigger]="dtEnglish"
                                placeholder="Choose date"
                            />
                            <ngx-date-time #dtEnglish />
                            @if (englishDate()) {
                                <div class="selected-value">
                                    {{ englishDate() | date: 'medium' : undefined : 'en-US' }}
                                </div>
                            }
                        </div>
                        <div class="config-info">
                            <strong>Config:</strong>
                            Default (no wrapper)
                        </div>
                    </div>

                    <div class="picker-card">
                        <div class="picker-header">
                            <span class="flag" aria-hidden="true">🇫🇷</span>
                            <h4 lang="fr">Français</h4>
                        </div>
                        <div class="input-group" lang="fr">
                            <label for="lazy-french-date">Sélectionnez une date:</label>
                            <app-french-picker
                                inputId="lazy-french-date"
                                [control]="frenchDateControl"
                                placeholder="Choisir une date"
                            />
                            @if (frenchDate()) {
                                <div class="selected-value">
                                    {{ frenchDate() | date: 'medium' : undefined : 'fr' }}
                                </div>
                            }
                        </div>
                        <div class="config-info">
                            <strong>Wrapper:</strong>
                            &lt;app-french-picker&gt;
                        </div>
                    </div>

                    <div class="picker-card">
                        <div class="picker-header">
                            <span class="flag" aria-hidden="true">🇩🇪</span>
                            <h4 lang="de">Deutsch</h4>
                        </div>
                        <div class="input-group" lang="de">
                            <label for="lazy-german-date">Datum auswählen:</label>
                            <app-german-picker
                                inputId="lazy-german-date"
                                [control]="germanDateControl"
                                placeholder="Datum wählen"
                            />
                            @if (germanDate()) {
                                <div class="selected-value">
                                    {{ germanDate() | date: 'medium' : undefined : 'de' }}
                                </div>
                            }
                        </div>
                        <div class="config-info">
                            <strong>Wrapper:</strong>
                            &lt;app-german-picker&gt;
                        </div>
                    </div>

                    <div class="picker-card">
                        <div class="picker-header">
                            <span class="flag" aria-hidden="true">🇪🇸</span>
                            <h4 lang="es">Español</h4>
                        </div>
                        <div class="input-group" lang="es">
                            <label for="lazy-spanish-date">Seleccionar fecha:</label>
                            <app-spanish-picker
                                inputId="lazy-spanish-date"
                                [control]="spanishDateControl"
                                placeholder="Elegir fecha"
                            />
                            @if (spanishDate()) {
                                <div class="selected-value">
                                    {{ spanishDate() | date: 'medium' : undefined : 'es' }}
                                </div>
                            }
                        </div>
                        <div class="config-info">
                            <strong>Wrapper:</strong>
                            &lt;app-spanish-picker&gt;
                        </div>
                    </div>
                </div>
                <app-code [code]="code.frenchPicker" />
            </section>

            <section class="demo-section">
                <h3>🇸🇦 Range Picker with Arabic (RTL)</h3>
                <p class="hint">Wrapper component with RTL support and Arabic labels</p>

                <div class="picker-card rtl-card">
                    <div class="input-group" dir="rtl" lang="ar">
                        <label for="lazy-arabic-range">اختر نطاق التاريخ:</label>
                        <app-arabic-picker
                            inputId="lazy-arabic-range"
                            [control]="arabicRangeControl"
                            placeholder="اختر النطاق"
                        />
                        @if (arabicRange()[0]) {
                            <div class="range-result">
                                <div class="range-item">
                                    <span class="range-label">من:</span>
                                    <span class="range-value">
                                        {{ arabicRange()[0] | date: 'medium' : undefined : 'ar' }}
                                    </span>
                                </div>
                                @if (arabicRange()[1]) {
                                    <div class="range-item">
                                        <span class="range-label">إلى:</span>
                                        <span class="range-value">
                                            {{
                                                arabicRange()[1] | date: 'medium' : undefined : 'ar'
                                            }}
                                        </span>
                                    </div>
                                }
                            </div>
                        }
                    </div>
                    <div class="config-info" dir="rtl" lang="ar">
                        <strong>المغلف:</strong>
                        &lt;app-arabic-picker&gt;
                    </div>
                </div>
                <app-code [code]="code.arabicPicker" />
            </section>

            <section class="demo-section">
                <h3>📝 Implementation Examples</h3>

                <p class="hint">
                    FrenchIntl is a class of the labels, as on the
                    <a routerLink="/localization">Localization</a>
                    tab
                </p>

                <div class="config-card">
                    <h4>Step 1: Create Wrapper Component with Providers</h4>
                    <app-code [code]="code.wrapperComponent" />
                </div>

                <div class="config-card">
                    <h4>Step 2: Use Wrapper Components</h4>
                    <app-code [code]="code.wrapperUsage" />
                </div>
            </section>
        </div>
    `,
    styles: `
        :host {
            --demo-width: 1400px;
            --demo-accent: #4caf50;
            --demo-tint: #e8f5e9;
            --demo-ink: #2e7d32;
        }

        .info-banner {
            display: flex;
            gap: 1.5rem;
            background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
            padding: 2rem;
            border-radius: 12px;
            margin-bottom: 2rem;
            border-left: 4px solid #2196f3;
        }

        .banner-icon {
            font-size: 3rem;
            line-height: 1;
        }

        .banner-content h3 {
            margin: 0 0 0.5rem 0;
            color: #1565c0;
            font-size: 1.3rem;
        }

        .banner-content p {
            margin: 0 0 1rem 0;
            color: #555;
        }

        .banner-content ul {
            margin: 0;
            padding-left: 1.5rem;
            color: #555;
        }

        .banner-content li {
            margin-bottom: 0.5rem;
        }

        h4 {
            margin: 0 0 0.5rem 0;
            color: #555;
            font-size: 1.1rem;
        }

        .hint {
            margin-bottom: 1.5rem;
        }

        .pickers-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 1.5rem;
        }

        .picker-card {
            background: white;
            padding: 1.5rem;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .rtl-card {
            max-width: 600px;
            margin: 0 auto;
        }

        .picker-header {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            margin-bottom: 1rem;
            padding-bottom: 0.75rem;
            border-bottom: 2px solid #4caf50;
        }

        .flag {
            font-size: 2rem;
        }

        .picker-header h4 {
            margin: 0;
            color: #4caf50;
            font-size: 1.2rem;
        }

        .input-group {
            margin-bottom: 1rem;
        }

        label {
            font-size: 0.95rem;
        }

        .selected-value {
            text-align: center;
        }

        .config-info {
            padding: 0.75rem;
            background: #f5f5f5;
            border-radius: 4px;
            font-size: 0.85rem;
            color: #666;
            text-align: center;
        }

        @media (max-width: 768px) {
            .pickers-grid {
                grid-template-columns: 1fr;
            }
        }
    `,
})
export class LazyLocaleProviders {
    protected readonly code = CODE;

    protected readonly englishDateControl = new FormControl<Date | null>(null);
    protected readonly englishDate = controlValue(this.englishDateControl);
    protected readonly frenchDateControl = new FormControl<Date | null>(null);
    protected readonly frenchDate = controlValue(this.frenchDateControl);
    protected readonly germanDateControl = new FormControl<Date | null>(null);
    protected readonly germanDate = controlValue(this.germanDateControl);
    protected readonly spanishDateControl = new FormControl<Date | null>(null);
    protected readonly spanishDate = controlValue(this.spanishDateControl);
    protected readonly arabicRangeControl = new FormControl<(Date | null)[]>([], {
        nonNullable: true,
    });
    protected readonly arabicRange = controlValue(this.arabicRangeControl);
}
