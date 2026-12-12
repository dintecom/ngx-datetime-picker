import { Dir } from '@angular/cdk/bidi';
import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
    DateTimeAdapter,
    NGX_DATE_TIME_DEFAULT_LABELS,
    NGX_DATE_TIME_LOCALE,
    NgxDateTime,
    NgxDateTimeInline,
    NgxDateTimeInput,
    NgxDateTimeIntl,
    NgxDateTimeLabels,
    NgxDateTimeTrigger,
    provideNgxNativeDateAdapter,
} from '../../../projects/picker/src/public-api';
import { Code, html, ts } from '../code';
import { controlValue } from '../control-value';
import {
    ARABIC_LABELS,
    FRENCH_LABELS,
    GERMAN_LABELS,
    JAPANESE_LABELS,
    SPANISH_LABELS,
} from './locales';

interface PageTexts {
    hint: string;
    dateLabel: string;
    datePlaceholder: string;
    selected: string;
    rangeHint: string;
    rangeLabel: string;
    rangePlaceholder: string;
    dateTimeLabel: string;
    dateTimePlaceholder: string;
    timeHint: string;
}

interface LocaleOption {
    code: string;
    name: string;
    flag: string;
    direction: 'ltr' | 'rtl';
    labels: NgxDateTimeLabels;
    texts: PageTexts;
}

const LOCALES: LocaleOption[] = [
    {
        code: 'en-US',
        name: 'English (US)',
        flag: '🇺🇸',
        direction: 'ltr',
        labels: NGX_DATE_TIME_DEFAULT_LABELS,
        texts: {
            hint: 'Click to open calendar with translated labels (Cancel, Set, From, To, etc.)',
            dateLabel: 'Select date:',
            datePlaceholder: 'Choose date',
            selected: 'Selected: ',
            rangeHint: 'Notice the "From" and "To" labels are translated',
            rangeLabel: 'Select date range:',
            rangePlaceholder: 'Choose date range',
            dateTimeLabel: 'Select date and time:',
            dateTimePlaceholder: 'Choose date and time',
            timeHint:
                'AM/PM are the names of the locale, hour12AMLabel and hour12PMLabel replace them',
        },
    },
    {
        code: 'ar',
        name: 'العربية (Arabic)',
        flag: '🇸🇦',
        direction: 'rtl',
        labels: ARABIC_LABELS,
        texts: {
            hint: 'انقر لفتح التقويم مع التسميات المترجمة (إلغاء، تعيين، من، إلى، إلخ)',
            dateLabel: 'اختر التاريخ:',
            datePlaceholder: 'اختر التاريخ',
            selected: 'المحدد: ',
            rangeHint: 'لاحظ أن تسميات "من" و "إلى" مترجمة',
            rangeLabel: 'اختر نطاق التاريخ:',
            rangePlaceholder: 'اختر نطاق التاريخ',
            dateTimeLabel: 'اختر التاريخ والوقت:',
            dateTimePlaceholder: 'اختر التاريخ والوقت',
            timeHint: 'ص/م هي أسماء اللغة، وhour12AMLabel وhour12PMLabel تستبدلها',
        },
    },
    {
        code: 'fr',
        name: 'Français (French)',
        flag: '🇫🇷',
        direction: 'ltr',
        labels: FRENCH_LABELS,
        texts: {
            hint: 'Cliquez pour ouvrir le calendrier avec les libellés traduits (Annuler, Valider, De, À, etc.)',
            dateLabel: 'Sélectionnez une date:',
            datePlaceholder: 'Choisir une date',
            selected: 'Sélectionné: ',
            rangeHint: 'Remarquez que les libellés "De" et "À" sont traduits',
            rangeLabel: 'Sélectionnez une plage de dates:',
            rangePlaceholder: 'Choisir une plage',
            dateTimeLabel: 'Sélectionnez date et heure:',
            dateTimePlaceholder: 'Choisir date et heure',
            timeHint:
                'AM/PM sont les noms de la locale, hour12AMLabel et hour12PMLabel les remplacent',
        },
    },
    {
        code: 'de',
        name: 'Deutsch (German)',
        flag: '🇩🇪',
        direction: 'ltr',
        labels: GERMAN_LABELS,
        texts: {
            hint: 'Klicken Sie, um den Kalender mit übersetzten Beschriftungen zu öffnen (Abbrechen, Bestätigen, Von, Bis usw.)',
            dateLabel: 'Datum auswählen:',
            datePlaceholder: 'Datum wählen',
            selected: 'Ausgewählt: ',
            rangeHint: 'Beachten Sie, dass die Beschriftungen "Von" und "Bis" übersetzt sind',
            rangeLabel: 'Datumsbereich auswählen:',
            rangePlaceholder: 'Bereich wählen',
            dateTimeLabel: 'Datum und Uhrzeit auswählen:',
            dateTimePlaceholder: 'Datum und Uhrzeit wählen',
            timeHint:
                'AM/PM sind die Namen des Gebietsschemas, hour12AMLabel und hour12PMLabel ersetzen sie',
        },
    },
    {
        code: 'es',
        name: 'Español (Spanish)',
        flag: '🇪🇸',
        direction: 'ltr',
        labels: SPANISH_LABELS,
        texts: {
            hint: 'Haga clic para abrir el calendario con etiquetas traducidas (Cancelar, Aceptar, Desde, Hasta, etc.)',
            dateLabel: 'Seleccionar fecha:',
            datePlaceholder: 'Elegir fecha',
            selected: 'Seleccionado: ',
            rangeHint: 'Observe que las etiquetas "Desde" y "Hasta" están traducidas',
            rangeLabel: 'Seleccionar rango de fechas:',
            rangePlaceholder: 'Elegir rango',
            dateTimeLabel: 'Seleccionar fecha y hora:',
            dateTimePlaceholder: 'Elegir fecha y hora',
            timeHint:
                'AM/PM son los nombres de la configuración regional, hour12AMLabel y hour12PMLabel los reemplazan',
        },
    },
    {
        code: 'ja',
        name: '日本語 (Japanese)',
        flag: '🇯🇵',
        direction: 'ltr',
        labels: JAPANESE_LABELS,
        texts: {
            hint: '翻訳されたラベルでカレンダーを開くにはクリックしてください（キャンセル、設定、開始、終了など）',
            dateLabel: '日付を選択:',
            datePlaceholder: '日付を選択',
            selected: '選択済み: ',
            rangeHint: '「開始」と「終了」のラベルが翻訳されていることに注意してください',
            rangeLabel: '日付範囲を選択:',
            rangePlaceholder: '範囲を選択',
            dateTimeLabel: '日時を選択:',
            dateTimePlaceholder: '日時を選択',
            timeHint: 'AM/PMはロケールの名前です。hour12AMLabelとhour12PMLabelで置き換えられます',
        },
    },
];

/** Gives the pickers inside it their own adapter and labels in English, whatever the language of the page */
@Component({
    selector: 'app-english-locale',
    providers: [
        provideNgxNativeDateAdapter(),
        NgxDateTimeIntl,
        { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
    ],
    template: '<ng-content />',
})
export class EnglishLocale {}

const CODE = {
    localizedPicker: [
        ts`// The providers of this component: provideNgxNativeDateAdapter(), NgxDateTimeIntl
private readonly adapter = inject(DateTimeAdapter);
private readonly intl = inject(NgxDateTimeIntl);

changeLocale(locale: string, labels: NgxDateTimeLabels) {
  this.adapter.setLocale(locale);  // Month and day names, formats
  this.intl.labels.set(labels);    // Buttons and screen reader labels
}`,
        html`
            <!-- Dir of '@angular/cdk/bidi': the popup takes the direction too -->
            <div [dir]="direction()">
                <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="date" />
                <ngx-date-time #picker />
            </div>
        `,
    ],
    rangeLabels: [
        ts`intl.labels.update(labels => ({ ...labels, rangeFromLabel: 'De', rangeToLabel: 'À' }));`,
        html`
            <input
                [ngxDateTime]="picker"
                [ngxDateTimeTrigger]="picker"
                selectMode="range"
                [formControl]="range"
            />
            <ngx-date-time #picker />
        `,
    ],
    amPmLabels: [
        ts`intl.labels.update(labels => ({ ...labels, hour12AMLabel: 'du matin', hour12PMLabel: 'du soir' }));`,
        html`
            <input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [formControl]="dateTime" />
            <ngx-date-time #picker pickerType="dateTime" hour12Timer />
        `,
    ],
    inlineCalendar: html`
        <!-- The calendar follows the locale of the adapter, dir puts it right to left -->
        <div [dir]="direction()">
            <ngx-date-time-inline pickerType="date" [formControl]="date" />
        </div>
    `,
    customLabels: ts`import { Injectable, signal } from '@angular/core';
import { NgxDateTimeIntl, NGX_DATE_TIME_DEFAULT_LABELS } from '@dintecom/ngx-datetime-picker';

@Injectable()
export class FrenchIntl extends NgxDateTimeIntl {
  override readonly labels = signal({
    ...NGX_DATE_TIME_DEFAULT_LABELS,
    cancelBtnLabel: 'Annuler',
    setBtnLabel: 'Valider',
    rangeFromLabel: 'De',
    rangeToLabel: 'À',
    prevMonthLabel: 'Mois précédent',
    nextMonthLabel: 'Mois suivant',
    // ... other labels
  });
}

// Or change the labels while the application runs: they are a signal,
// the pickers show the new ones at once
inject(NgxDateTimeIntl).labels.update(labels => ({ ...labels, cancelBtnLabel: 'Annuler' }));`,
    provideLabels: ts`// In component
@Component({
  providers: [
    { provide: NgxDateTimeIntl, useClass: FrenchIntl }
  ]
})

// Or globally in main.ts
bootstrapApplication(App, {
  providers: [
    provideNgxNativeDateAdapter(),
    { provide: NgxDateTimeIntl, useClass: FrenchIntl }
  ]
});`,
    registerLocaleData: ts`import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';

// The picker does not need it, DatePipe does
registerLocaleData(localeFr, 'fr');

// Then use 'fr' as third parameter in DatePipe
// Example: date:'full':undefined:'fr'`,
};

@Component({
    selector: 'app-localization',
    // The locale and the labels of this page: its pickers change them, the other pages keep theirs
    providers: [provideNgxNativeDateAdapter(), NgxDateTimeIntl],
    imports: [
        Code,
        ReactiveFormsModule,
        DatePipe,
        NgxDateTime,
        NgxDateTimeTrigger,
        NgxDateTimeInput,
        NgxDateTimeInline,
        Dir,
        EnglishLocale,
    ],
    template: `
        <div class="demo-container boxed-hints">
            <h2 class="demo-title">🌍 Localization & Internationalization</h2>
            <p class="demo-description">
                Multi-language support with translated labels and RTL (Right-to-Left) languages.
            </p>

            <section class="demo-section locale-selector">
                <h3>🌍 Select Language</h3>
                <div class="locale-grid">
                    @for (option of locales; track option.code) {
                        <button
                            class="locale-button"
                            [class.active]="locale() === option"
                            [attr.aria-pressed]="locale() === option"
                            (click)="changeLocale(option)"
                        >
                            <span class="locale-flag" aria-hidden="true">{{ option.flag }}</span>
                            <span class="locale-name">{{ option.name }}</span>
                            @if (option.direction === 'rtl') {
                                <span class="rtl-badge">RTL</span>
                            }
                        </button>
                    }
                </div>
                <div class="current-locale-info">
                    <strong>Current Locale:</strong>
                    {{ locale().code }}
                    <span class="separator">|</span>
                    <strong>Direction:</strong>
                    {{ locale().direction }}
                </div>
            </section>

            <section class="demo-section" [dir]="locale().direction">
                <h3>{{ locale().name }} - Localized Picker</h3>
                <p class="hint" [attr.lang]="locale().code">{{ locale().texts.hint }}</p>
                <div class="input-group" [attr.lang]="locale().code">
                    <label for="localized-date">{{ locale().texts.dateLabel }}</label>
                    <input
                        id="localized-date"
                        [formControl]="localizedDateControl"
                        [ngxDateTime]="dt1"
                        [ngxDateTimeTrigger]="dt1"
                        [placeholder]="locale().texts.datePlaceholder"
                    />
                    <ngx-date-time #dt1 />
                    @if (localizedDate()) {
                        <div class="selected-value">
                            <strong>{{ locale().texts.selected }}</strong>
                            {{ localizedDate() | date: 'full' : undefined : locale().code }}
                        </div>
                    }
                </div>
                <app-code [code]="code.localizedPicker" />
            </section>

            <section class="demo-section" [dir]="locale().direction">
                <h3>📊 Range Picker - Localized "From" & "To" Labels</h3>
                <p class="hint" [attr.lang]="locale().code">{{ locale().texts.rangeHint }}</p>
                <div class="input-group" [attr.lang]="locale().code">
                    <label for="localized-range">{{ locale().texts.rangeLabel }}</label>
                    <input
                        id="localized-range"
                        [formControl]="rangeDateControl"
                        selectMode="range"
                        [ngxDateTime]="dt2"
                        [ngxDateTimeTrigger]="dt2"
                        [placeholder]="locale().texts.rangePlaceholder"
                    />
                    <ngx-date-time #dt2 />
                    @if (rangeDate()[0]) {
                        <div class="range-result">
                            <div class="range-item">
                                <span class="range-label">
                                    {{ locale().labels.rangeFromLabel }}
                                </span>
                                <span class="range-value">
                                    {{
                                        rangeDate()[0] | date: 'medium' : undefined : locale().code
                                    }}
                                </span>
                            </div>
                            @if (rangeDate()[1]) {
                                <div class="range-item">
                                    <span class="range-label">
                                        {{ locale().labels.rangeToLabel }}
                                    </span>
                                    <span class="range-value">
                                        {{
                                            rangeDate()[1]
                                                | date: 'medium' : undefined : locale().code
                                        }}
                                    </span>
                                </div>
                            }
                        </div>
                    }
                </div>
                <app-code [code]="code.rangeLabels" />
            </section>

            <section class="demo-section" [dir]="locale().direction">
                <h3>⏰ DateTime - Localized AM/PM Labels</h3>
                <p class="hint" [attr.lang]="locale().code">{{ locale().texts.timeHint }}</p>
                <div class="input-group" [attr.lang]="locale().code">
                    <label for="localized-date-time">{{ locale().texts.dateTimeLabel }}</label>
                    <input
                        id="localized-date-time"
                        [formControl]="dateTimeControl"
                        [ngxDateTime]="dt3"
                        [ngxDateTimeTrigger]="dt3"
                        [placeholder]="locale().texts.dateTimePlaceholder"
                    />
                    <ngx-date-time #dt3 pickerType="dateTime" hour12Timer />
                    @if (dateTime()) {
                        <div class="selected-value">
                            <strong>{{ locale().texts.selected }}</strong>
                            {{ dateTime() | date: 'full' : undefined : locale().code }}
                        </div>
                    }
                </div>
                <app-code [code]="code.amPmLabels" />
            </section>

            <section class="demo-section">
                <h3>📅 Inline Calendar Comparison</h3>
                <div class="inline-comparison">
                    <div class="inline-card">
                        <h4 id="comparison-english">🇺🇸 English</h4>
                        <app-english-locale role="group" aria-labelledby="comparison-english">
                            <ngx-date-time-inline
                                [formControl]="comparisonDate1Control"
                                pickerType="date"
                            />
                        </app-english-locale>
                    </div>
                    <div class="inline-card">
                        <h4 id="comparison-current">{{ locale().name }}</h4>
                        <div
                            [dir]="locale().direction"
                            [attr.lang]="locale().code"
                            role="group"
                            aria-labelledby="comparison-current"
                        >
                            <ngx-date-time-inline
                                [formControl]="comparisonDate2Control"
                                pickerType="date"
                            />
                        </div>
                    </div>
                </div>
                <app-code [code]="code.inlineCalendar" />
            </section>

            <section class="demo-section">
                <h3>📖 Current Locale Labels (NgxDateTimeIntl)</h3>
                <div class="labels-table">
                    <div class="label-row">
                        <div class="label-key">Cancel Button:</div>
                        <div class="label-value">{{ locale().labels.cancelBtnLabel }}</div>
                    </div>
                    <div class="label-row">
                        <div class="label-key">Set Button:</div>
                        <div class="label-value">{{ locale().labels.setBtnLabel }}</div>
                    </div>
                    <div class="label-row">
                        <div class="label-key">Range From:</div>
                        <div class="label-value">{{ locale().labels.rangeFromLabel }}</div>
                    </div>
                    <div class="label-row">
                        <div class="label-key">Range To:</div>
                        <div class="label-value">{{ locale().labels.rangeToLabel }}</div>
                    </div>
                    <div class="label-row">
                        <div class="label-key">AM Label:</div>
                        <div class="label-value">
                            {{ locale().labels.hour12AMLabel ?? 'of the locale' }}
                        </div>
                    </div>
                    <div class="label-row">
                        <div class="label-key">PM Label:</div>
                        <div class="label-value">
                            {{ locale().labels.hour12PMLabel ?? 'of the locale' }}
                        </div>
                    </div>
                    <div class="label-row">
                        <div class="label-key">Previous Month:</div>
                        <div class="label-value">{{ locale().labels.prevMonthLabel }}</div>
                    </div>
                    <div class="label-row">
                        <div class="label-key">Next Month:</div>
                        <div class="label-value">{{ locale().labels.nextMonthLabel }}</div>
                    </div>
                </div>
            </section>

            <section class="demo-section">
                <h3>⚙️ Configuration Guide</h3>

                <div class="config-card">
                    <h4>Step 1: Create Custom Label Class</h4>
                    <app-code [code]="code.customLabels" />
                </div>

                <div class="config-card">
                    <h4>Step 2: Provide in a Component or the App</h4>
                    <app-code [code]="code.provideLabels" />
                </div>

                <div class="config-card">
                    <h4>Optional: Register Angular Locales for DatePipe</h4>
                    <app-code [code]="code.registerLocaleData" />
                </div>

                <div class="config-card">
                    <h4>Available Label Properties</h4>
                    <div class="properties-grid">
                        <div class="property-item">
                            <code>cancelBtnLabel</code>
                            - Cancel button text
                        </div>
                        <div class="property-item">
                            <code>setBtnLabel</code>
                            - Set/Confirm button text
                        </div>
                        <div class="property-item">
                            <code>rangeFromLabel</code>
                            - Range start label
                        </div>
                        <div class="property-item">
                            <code>rangeToLabel</code>
                            - Range end label
                        </div>
                        <div class="property-item">
                            <code>hour12AMLabel</code>
                            - AM label, null takes the one of the locale
                        </div>
                        <div class="property-item">
                            <code>hour12PMLabel</code>
                            - PM label, null takes the one of the locale
                        </div>
                        <div class="property-item">
                            <code>prevMonthLabel</code>
                            - Previous month aria-label
                        </div>
                        <div class="property-item">
                            <code>nextMonthLabel</code>
                            - Next month aria-label
                        </div>
                        <div class="property-item">
                            <code>prevYearLabel</code>
                            - Previous year aria-label
                        </div>
                        <div class="property-item">
                            <code>nextYearLabel</code>
                            - Next year aria-label
                        </div>
                        <div class="property-item">
                            <code>prevMultiYearLabel</code>
                            - Previous years aria-label, &#123;count&#125; is the number of years
                        </div>
                        <div class="property-item">
                            <code>nextMultiYearLabel</code>
                            - Next years aria-label, &#123;count&#125; is the number of years
                        </div>
                        <div class="property-item">
                            <code>switchToMonthViewLabel</code>
                            - Switch view aria-label
                        </div>
                        <div class="property-item">
                            <code>switchToMultiYearViewLabel</code>
                            - Multi-year view label
                        </div>
                        <div class="property-item">
                            <code>upHourLabel</code>
                            ,
                            <code>downHourLabel</code>
                            - Hour arrows aria-labels, the same for minutes and seconds
                        </div>
                        <div class="property-item">
                            <code>hourInputLabel</code>
                            ,
                            <code>minuteInputLabel</code>
                            ,
                            <code>secondInputLabel</code>
                            - Timer inputs labels
                        </div>
                    </div>
                </div>
            </section>
        </div>
    `,
    styles: `
        :host {
            --demo-width: 1200px;
            --demo-accent: #ff5722;
            --demo-tint: #ffebee;
            --demo-ink: #b71c1c;
        }

        h4 {
            color: #555;
            font-size: 1.1rem;
            margin-top: 0;
            margin-bottom: 0.75rem;
        }

        .locale-selector {
            background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
            border-inline-start-color: #ff9800;
        }

        .locale-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 1rem;
            margin-bottom: 1rem;
        }

        .locale-button {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            padding: 1rem;
            background: white;
            border: 2px solid #ddd;
            border-radius: 8px;
            cursor: pointer;
            transition: all 0.3s;
            font-size: 1rem;
        }

        .locale-button:hover {
            border-color: #ff5722;
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(255, 87, 34, 0.2);
        }

        .locale-button.active {
            background: #ff5722;
            color: white;
            border-color: #ff5722;
            font-weight: 600;
        }

        .locale-flag {
            font-size: 1.5rem;
        }

        .locale-name {
            flex: 1;
        }

        .rtl-badge {
            padding: 0.25rem 0.5rem;
            background: #ff9800;
            color: white;
            border-radius: 4px;
            font-size: 0.75rem;
            font-weight: 600;
        }

        .locale-button.active .rtl-badge {
            background: rgba(255, 255, 255, 0.3);
        }

        .current-locale-info {
            padding: 1rem;
            background: white;
            border-radius: 4px;
            text-align: center;
            font-size: 0.95rem;
        }

        .separator {
            margin: 0 1rem;
            color: #ddd;
        }

        .inline-comparison {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
            gap: 1.5rem;
        }

        .inline-card {
            background: white;
            padding: 1.25rem;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .inline-card h4 {
            margin: 0 0 1rem 0;
            padding-bottom: 0.5rem;
            border-bottom: 2px solid #ff5722;
            color: #ff5722;
        }

        .labels-table {
            background: white;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .label-row {
            display: grid;
            grid-template-columns: 200px 1fr;
            padding: 0.75rem 1rem;
            border-bottom: 1px solid #e0e0e0;
        }

        .label-row:last-child {
            border-bottom: none;
        }

        .label-row:nth-child(even) {
            background: #f5f5f5;
        }

        .label-key {
            font-weight: 600;
            color: #555;
        }

        .label-value {
            color: #ff5722;
            font-weight: 500;
        }

        code {
            background: #fff3e0;
            padding: 0.2rem 0.4rem;
            border-radius: 3px;
            color: #e65100;
            font-family: 'Courier New', monospace;
            font-size: 0.9rem;
        }

        .properties-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(250px, 100%), 1fr));
            gap: 0.75rem;
        }

        .property-item {
            padding: 0.75rem;
            background: #f5f5f5;
            border-radius: 4px;
            font-size: 0.9rem;
        }

        .property-item code {
            background: #ff5722;
            color: white;
            font-weight: 600;
            margin-right: 0.5rem;
        }

        @media (max-width: 768px) {
            .label-row {
                grid-template-columns: 1fr;
                gap: 0.25rem;
            }

            .inline-comparison {
                grid-template-columns: 1fr;
            }
        }

        /* A phone: the picker is 18.5em wide */
        @media (max-width: 480px) {
            .inline-card {
                padding: 0.5rem;
                overflow-x: auto;
            }
        }
    `,
})
export class Localization {
    protected readonly code = CODE;

    private readonly dateAdapter = inject(DateTimeAdapter<Date>);
    private readonly intl = inject(NgxDateTimeIntl);

    protected readonly locales = LOCALES;

    /** The language of the page */
    protected readonly locale = signal(LOCALES[0]);

    protected readonly localizedDateControl = new FormControl<Date | null>(null);
    protected readonly localizedDate = controlValue(this.localizedDateControl);
    protected readonly rangeDateControl = new FormControl<(Date | null)[]>([], {
        nonNullable: true,
    });
    protected readonly rangeDate = controlValue(this.rangeDateControl);
    protected readonly dateTimeControl = new FormControl<Date | null>(null);
    protected readonly dateTime = controlValue(this.dateTimeControl);
    protected readonly comparisonDate1Control = new FormControl<Date | null>(new Date());
    protected readonly comparisonDate2Control = new FormControl<Date | null>(new Date());

    protected changeLocale(locale: LocaleOption): void {
        this.locale.set(locale);
        this.dateAdapter.setLocale(locale.code);
        // The labels are a signal: the pickers show the new ones at once
        this.intl.labels.set(locale.labels);
    }
}
