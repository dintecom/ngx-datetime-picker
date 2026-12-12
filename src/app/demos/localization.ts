import { Dir } from '@angular/cdk/bidi';
import { DatePipe } from '@angular/common';
import { Component, Directive, inject, Injectable, input, signal } from '@angular/core';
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
    timeHint: string;
    rangeLabel: string;
    rangePlaceholder: string;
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
            rangeLabel: 'Select date range:',
            rangePlaceholder: 'Choose date range',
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
            rangeLabel: 'اختر نطاق التاريخ:',
            rangePlaceholder: 'اختر نطاق التاريخ',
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
            rangeLabel: 'Sélectionnez une plage de dates:',
            rangePlaceholder: 'Choisir une plage',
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
            rangeLabel: 'Datumsbereich auswählen:',
            rangePlaceholder: 'Bereich wählen',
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
            rangeLabel: 'Seleccionar rango de fechas:',
            rangePlaceholder: 'Elegir rango',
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
            rangeLabel: '日付範囲を選択:',
            rangePlaceholder: '範囲を選択',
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

/** The inputs of a wrapper: it takes the form control of the page */
@Directive()
abstract class LocalePicker {
    readonly control = input.required<FormControl<Date | null>>();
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
export class FrenchPicker extends LocalePicker {}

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
export class GermanPicker extends LocalePicker {}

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
export class SpanishPicker extends LocalePicker {}

/** The labels of NgxDateTimeIntl in the reference table: the key and what it names */
const LABELS: readonly (readonly [keyof NgxDateTimeLabels, string])[] = [
    ['cancelBtnLabel', 'The Cancel button'],
    ['setBtnLabel', 'The Set button'],
    ['rangeFromLabel', "The 'from' of a range"],
    ['rangeToLabel', "The 'to' of a range"],
    ['hour12AMLabel', 'AM, null takes the name of the locale'],
    ['hour12PMLabel', 'PM, null takes the name of the locale'],
    ['pickerLabel', 'The popup and the dialog, for the screen readers'],
    ['prevMonthLabel', 'The previous month arrow'],
    ['nextMonthLabel', 'The next month arrow'],
    ['prevYearLabel', 'The previous year arrow'],
    ['nextYearLabel', 'The next year arrow'],
    ['prevMultiYearLabel', 'The previous years arrow, {count} is the number of years'],
    ['nextMultiYearLabel', 'The next years arrow, {count} is the number of years'],
    ['switchToMonthViewLabel', 'The period button in the years'],
    ['switchToMultiYearViewLabel', 'The period button in the days'],
    ['minDateLabel', 'The hint of a date before min, {date} is the min'],
    ['maxDateLabel', 'The hint of a date after max, {date} is the max'],
    ['maxRangeStartLabel', 'The hint of a date before the longest range'],
    ['maxRangeEndLabel', 'The hint of a date after the longest range'],
    ['upHourLabel', 'The hour arrows, the same for the minutes and the seconds'],
    ['hourInputLabel', 'The input of the hours, the same for the minutes and the seconds'],
];

const CODE = {
    application: [
        ts`// The providers of the application or of a page: provideNgxNativeDateAdapter(), NgxDateTimeIntl
private readonly adapter = inject(DateTimeAdapter);
private readonly intl = inject(NgxDateTimeIntl);

changeLocale(locale: string, labels: NgxDateTimeLabels) {
  this.adapter.setLocale(locale); // The names of the months and the days, the formats, AM/PM
  this.intl.labels.set(labels);   // The buttons, From and To, the labels for the screen readers
}

// One label: they are a signal, the pickers show the new ones at once
this.intl.labels.update(labels => ({ ...labels, hour12AMLabel: 'du matin', hour12PMLabel: 'du soir' }));`,
        html`
            <!-- Dir of '@angular/cdk/bidi': the popup takes the direction too -->
            <div [dir]="direction()">
                <input
                    [ngxDateTime]="picker"
                    [ngxDateTimeTrigger]="picker"
                    selectMode="range"
                    [formControl]="range"
                />
                <ngx-date-time #picker pickerType="dateTime" hour12Timer />
            </div>
        `,
    ],
    inlineCalendar: html`
        <!-- The calendar follows the locale of the adapter: the first day of the week, the names -->
        <div [dir]="direction()">
            <ngx-date-time-inline pickerType="date" [formControl]="date" />
        </div>
    `,
    component: [
        ts`@Component({
  selector: 'app-french-picker',
  imports: [ReactiveFormsModule, NgxDateTime, NgxDateTimeTrigger, NgxDateTimeInput],
  providers: [
    // The adapter, the labels and the locale of this component and of the pickers inside it
    provideNgxNativeDateAdapter(),
    { provide: NgxDateTimeIntl, useClass: FrenchIntl },
    { provide: NGX_DATE_TIME_LOCALE, useValue: 'fr' }
  ],
  template: \`
    <input [formControl]="control()" [ngxDateTime]="dt" [ngxDateTimeTrigger]="dt">
    <ngx-date-time #dt />
  \`
})
export class FrenchPicker {
  readonly control = input.required<FormControl<Date | null>>();
}`,
        html`
            <app-french-picker [control]="frenchDate" />
            <app-german-picker [control]="germanDate" />
        `,
    ],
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
    // ... the other labels
  });
}

// In the providers of a component, a route or the application
{ provide: NgxDateTimeIntl, useClass: FrenchIntl }`,
    registerLocaleData: ts`import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';

// The picker does not need it, DatePipe does: date:'full':undefined:'fr'
registerLocaleData(localeFr, 'fr');`,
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
        FrenchPicker,
        GermanPicker,
        SpanishPicker,
    ],
    template: `
        <div class="demo-container boxed-hints">
            <h2 class="demo-title">🌍 Localization</h2>
            <p class="demo-description">
                The language of the application, or of one component: the names of the months and
                the days, the formats, the labels and the direction from right to left.
            </p>

            <section class="demo-section locale-selector">
                <h3>🌍 The Language of the Application</h3>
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
                <div class="localized" [dir]="locale().direction" [attr.lang]="locale().code">
                    <p class="hint">{{ locale().texts.hint }}</p>
                    <p class="hint">{{ locale().texts.timeHint }}</p>
                    <div class="input-group">
                        <label for="localized-range">{{ locale().texts.rangeLabel }}</label>
                        <input
                            id="localized-range"
                            [formControl]="rangeControl"
                            selectMode="range"
                            [ngxDateTime]="dt1"
                            [ngxDateTimeTrigger]="dt1"
                            [placeholder]="locale().texts.rangePlaceholder"
                        />
                        <ngx-date-time #dt1 pickerType="dateTime" hour12Timer />
                        @if (range()[0]) {
                            <div class="range-result">
                                <div class="range-item">
                                    <span class="range-label">
                                        {{ locale().labels.rangeFromLabel }}
                                    </span>
                                    <span class="range-value">
                                        {{
                                            range()[0] | date: 'medium' : undefined : locale().code
                                        }}
                                    </span>
                                </div>
                                @if (range()[1]) {
                                    <div class="range-item">
                                        <span class="range-label">
                                            {{ locale().labels.rangeToLabel }}
                                        </span>
                                        <span class="range-value">
                                            {{
                                                range()[1]
                                                    | date: 'medium' : undefined : locale().code
                                            }}
                                        </span>
                                    </div>
                                }
                            </div>
                        }
                    </div>
                </div>
                <app-code [code]="code.application" />
            </section>

            <section class="demo-section">
                <h3>📅 The Calendar of the Language</h3>
                <p class="hint">
                    The first day of the week, the names of the days and the months, the digits and
                    the direction follow the language, next to the calendar in English.
                </p>
                <div class="cards">
                    <div class="card">
                        <h4 id="comparison-english">🇺🇸 English</h4>
                        <app-english-locale role="group" aria-labelledby="comparison-english">
                            <ngx-date-time-inline
                                [formControl]="comparisonEnglishControl"
                                pickerType="date"
                            />
                        </app-english-locale>
                    </div>
                    <div class="card">
                        <h4 id="comparison-current">{{ locale().flag }} {{ locale().name }}</h4>
                        <div
                            [dir]="locale().direction"
                            [attr.lang]="locale().code"
                            role="group"
                            aria-labelledby="comparison-current"
                        >
                            <ngx-date-time-inline
                                [formControl]="comparisonCurrentControl"
                                pickerType="date"
                            />
                        </div>
                    </div>
                </div>
                <app-code [code]="code.inlineCalendar" />
            </section>

            <section class="demo-section">
                <h3>🗺️ The Language of a Component</h3>
                <p class="hint">
                    A component with its own providers gives its pickers another language than the
                    one of the page: several languages on one page. The providers of a route work
                    the same way, so a language can come with the route that loads it.
                </p>
                <div class="cards">
                    <div class="card">
                        <h4>{{ locale().flag }} The page</h4>
                        <div class="input-group">
                            <label for="page-date">The language chosen above:</label>
                            <input
                                id="page-date"
                                [formControl]="pageDateControl"
                                [ngxDateTime]="dtPage"
                                [ngxDateTimeTrigger]="dtPage"
                            />
                            <ngx-date-time #dtPage />
                        </div>
                        <div class="config-info">No wrapper: the providers of the page</div>
                    </div>
                    <div class="card" lang="fr">
                        <h4>🇫🇷 Français</h4>
                        <div class="input-group">
                            <label for="french-date">Sélectionnez une date:</label>
                            <app-french-picker
                                inputId="french-date"
                                [control]="frenchDateControl"
                                placeholder="Choisir une date"
                            />
                        </div>
                        <div class="config-info">&lt;app-french-picker&gt;</div>
                    </div>
                    <div class="card" lang="de">
                        <h4>🇩🇪 Deutsch</h4>
                        <div class="input-group">
                            <label for="german-date">Datum auswählen:</label>
                            <app-german-picker
                                inputId="german-date"
                                [control]="germanDateControl"
                                placeholder="Datum wählen"
                            />
                        </div>
                        <div class="config-info">&lt;app-german-picker&gt;</div>
                    </div>
                    <div class="card" lang="es">
                        <h4>🇪🇸 Español</h4>
                        <div class="input-group">
                            <label for="spanish-date">Seleccionar fecha:</label>
                            <app-spanish-picker
                                inputId="spanish-date"
                                [control]="spanishDateControl"
                                placeholder="Elegir fecha"
                            />
                        </div>
                        <div class="config-info">&lt;app-spanish-picker&gt;</div>
                    </div>
                </div>
                <app-code [code]="code.component" />
            </section>

            <section class="demo-section">
                <h3>📖 The Labels</h3>
                <p class="hint">
                    The texts of the picker are the labels of
                    <code>NgxDateTimeIntl</code>
                    , the ones of the language chosen above in the table. A class of your own gives
                    the labels of a language that the library has not.
                </p>
                <div class="labels-table">
                    @for (label of labels; track label[0]) {
                        <div class="label-row">
                            <code>{{ label[0] }}</code>
                            <span class="label-what">{{ label[1] }}</span>
                            <span class="label-value" [attr.lang]="locale().code">
                                {{ locale().labels[label[0]] ?? 'the name of the locale' }}
                            </span>
                        </div>
                    }
                </div>
                <app-code [code]="code.customLabels" />
                <app-code [code]="code.registerLocaleData" />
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
            margin: 0 0 1rem;
            padding-bottom: 0.5rem;
            border-bottom: 2px solid #ff5722;
            color: #ff5722;
            font-size: 1.1rem;
        }

        .locale-selector {
            background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
            border-inline-start-color: #ff9800;
        }

        .locale-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 1rem;
            margin-bottom: 1.5rem;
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

        .localized {
            max-width: 600px;
        }

        .cards {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
            gap: 1.5rem;
            margin-bottom: 1rem;
        }

        .card {
            padding: 1.25rem;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .config-info {
            margin-top: 1rem;
            padding: 0.75rem;
            background: #f5f5f5;
            border-radius: 4px;
            font-size: 0.85rem;
            color: #666;
            text-align: center;
        }

        .labels-table {
            margin-bottom: 1rem;
            background: white;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .label-row {
            display: grid;
            grid-template-columns: 16rem 1fr 1fr;
            gap: 1rem;
            align-items: baseline;
            padding: 0.6rem 1rem;
            border-bottom: 1px solid #e0e0e0;
            font-size: 0.9rem;
        }

        .label-row:last-child {
            border-bottom: none;
        }

        .label-row:nth-child(even) {
            background: #f5f5f5;
        }

        .label-what {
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

        app-code + app-code {
            margin-top: 1rem;
        }

        @media (max-width: 768px) {
            .label-row {
                grid-template-columns: 1fr;
                gap: 0.25rem;
            }
        }
    `,
})
export class Localization {
    protected readonly code = CODE;
    protected readonly labels = LABELS;

    private readonly dateAdapter = inject(DateTimeAdapter<Date>);
    private readonly intl = inject(NgxDateTimeIntl);

    protected readonly locales = LOCALES;

    /** The language of the page */
    protected readonly locale = signal(LOCALES[0]);

    protected readonly rangeControl = new FormControl<(Date | null)[]>([], {
        nonNullable: true,
    });
    protected readonly range = controlValue(this.rangeControl);
    protected readonly comparisonEnglishControl = new FormControl<Date | null>(new Date());
    protected readonly comparisonCurrentControl = new FormControl<Date | null>(new Date());
    protected readonly pageDateControl = new FormControl<Date | null>(null);
    protected readonly frenchDateControl = new FormControl<Date | null>(null);
    protected readonly germanDateControl = new FormControl<Date | null>(null);
    protected readonly spanishDateControl = new FormControl<Date | null>(null);

    protected changeLocale(locale: LocaleOption): void {
        this.locale.set(locale);
        this.dateAdapter.setLocale(locale.code);
        // The labels are a signal: the pickers show the new ones at once
        this.intl.labels.set(locale.labels);
    }
}
