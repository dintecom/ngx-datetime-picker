import { Component, computed, signal, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { DatePipe, registerLocaleData } from '@angular/common';
import localeAr from '@angular/common/locales/ar';
import localeFr from '@angular/common/locales/fr';
import localeDe from '@angular/common/locales/de';
import localeEs from '@angular/common/locales/es';
import localeJa from '@angular/common/locales/ja';
import {
  OwlDateTime,
  OwlDateTimeTrigger,
  OwlDateTimeInput,
  OwlDateTimeInline,
  OwlDateTimeIntl,
  OWL_DATE_TIME_DEFAULT_LABELS,
  OwlDateTimeLabels,
  DateTimeAdapter
} from '../../../projects/picker/src/public-api';

// Register locales
registerLocaleData(localeAr, 'ar');
registerLocaleData(localeFr, 'fr');
registerLocaleData(localeDe, 'de');
registerLocaleData(localeEs, 'es');
registerLocaleData(localeJa, 'ja');

// The labels of each language: all of them, so that a switch of the language changes every label

const ENGLISH_LABELS = OWL_DATE_TIME_DEFAULT_LABELS;

const ARABIC_LABELS: OwlDateTimeLabels = {
  upSecondLabel: 'إضافة ثانية',
  downSecondLabel: 'إنقاص ثانية',
  upMinuteLabel: 'إضافة دقيقة',
  downMinuteLabel: 'إنقاص دقيقة',
  upHourLabel: 'إضافة ساعة',
  downHourLabel: 'إنقاص ساعة',
  hourInputLabel: 'الساعة',
  minuteInputLabel: 'الدقيقة',
  secondInputLabel: 'الثانية',
  prevMonthLabel: 'الشهر السابق',
  nextMonthLabel: 'الشهر القادم',
  prevYearLabel: 'السنة السابقة',
  nextYearLabel: 'السنة القادمة',
  prevMultiYearLabel: 'السنوات الـ {count} السابقة',
  nextMultiYearLabel: 'السنوات الـ {count} التالية',
  switchToMonthViewLabel: 'التغيير إلى عرض الشهر',
  switchToMultiYearViewLabel: 'اختر الشهر والسنة',
  cancelBtnLabel: 'إلغاء',
  setBtnLabel: 'تعيين',
  rangeFromLabel: 'من',
  rangeToLabel: 'إلى',
  hour12AMLabel: null,
  hour12PMLabel: null
};

const FRENCH_LABELS: OwlDateTimeLabels = {
  upSecondLabel: 'Ajouter une seconde',
  downSecondLabel: 'Retirer une seconde',
  upMinuteLabel: 'Ajouter une minute',
  downMinuteLabel: 'Retirer une minute',
  upHourLabel: 'Ajouter une heure',
  downHourLabel: 'Retirer une heure',
  hourInputLabel: 'Heure',
  minuteInputLabel: 'Minute',
  secondInputLabel: 'Seconde',
  prevMonthLabel: 'Mois précédent',
  nextMonthLabel: 'Mois suivant',
  prevYearLabel: 'Année précédente',
  nextYearLabel: 'Année suivante',
  prevMultiYearLabel: '{count} années précédentes',
  nextMultiYearLabel: '{count} années suivantes',
  switchToMonthViewLabel: 'Passer à la vue du mois',
  switchToMultiYearViewLabel: 'Choisir le mois et l\'année',
  cancelBtnLabel: 'Annuler',
  setBtnLabel: 'Valider',
  rangeFromLabel: 'De',
  rangeToLabel: 'À',
  hour12AMLabel: null,
  hour12PMLabel: null
};

const GERMAN_LABELS: OwlDateTimeLabels = {
  upSecondLabel: 'Eine Sekunde hinzufügen',
  downSecondLabel: 'Eine Sekunde abziehen',
  upMinuteLabel: 'Eine Minute hinzufügen',
  downMinuteLabel: 'Eine Minute abziehen',
  upHourLabel: 'Eine Stunde hinzufügen',
  downHourLabel: 'Eine Stunde abziehen',
  hourInputLabel: 'Stunde',
  minuteInputLabel: 'Minute',
  secondInputLabel: 'Sekunde',
  prevMonthLabel: 'Vorheriger Monat',
  nextMonthLabel: 'Nächster Monat',
  prevYearLabel: 'Vorheriges Jahr',
  nextYearLabel: 'Nächstes Jahr',
  prevMultiYearLabel: 'Vorherige {count} Jahre',
  nextMultiYearLabel: 'Nächste {count} Jahre',
  switchToMonthViewLabel: 'Zur Monatsansicht wechseln',
  switchToMultiYearViewLabel: 'Monat und Jahr wählen',
  cancelBtnLabel: 'Abbrechen',
  setBtnLabel: 'Bestätigen',
  rangeFromLabel: 'Von',
  rangeToLabel: 'Bis',
  hour12AMLabel: null,
  hour12PMLabel: null
};

const SPANISH_LABELS: OwlDateTimeLabels = {
  upSecondLabel: 'Añadir un segundo',
  downSecondLabel: 'Quitar un segundo',
  upMinuteLabel: 'Añadir un minuto',
  downMinuteLabel: 'Quitar un minuto',
  upHourLabel: 'Añadir una hora',
  downHourLabel: 'Quitar una hora',
  hourInputLabel: 'Hora',
  minuteInputLabel: 'Minuto',
  secondInputLabel: 'Segundo',
  prevMonthLabel: 'Mes anterior',
  nextMonthLabel: 'Mes siguiente',
  prevYearLabel: 'Año anterior',
  nextYearLabel: 'Año siguiente',
  prevMultiYearLabel: '{count} años anteriores',
  nextMultiYearLabel: '{count} años siguientes',
  switchToMonthViewLabel: 'Cambiar a vista de mes',
  switchToMultiYearViewLabel: 'Elegir mes y año',
  cancelBtnLabel: 'Cancelar',
  setBtnLabel: 'Aceptar',
  rangeFromLabel: 'Desde',
  rangeToLabel: 'Hasta',
  hour12AMLabel: null,
  hour12PMLabel: null
};

const JAPANESE_LABELS: OwlDateTimeLabels = {
  upSecondLabel: '1秒増やす',
  downSecondLabel: '1秒減らす',
  upMinuteLabel: '1分増やす',
  downMinuteLabel: '1分減らす',
  upHourLabel: '1時間増やす',
  downHourLabel: '1時間減らす',
  hourInputLabel: '時',
  minuteInputLabel: '分',
  secondInputLabel: '秒',
  prevMonthLabel: '前月',
  nextMonthLabel: '次月',
  prevYearLabel: '前年',
  nextYearLabel: '次年',
  prevMultiYearLabel: '前の{count}年',
  nextMultiYearLabel: '次の{count}年',
  switchToMonthViewLabel: '月表示に切り替え',
  switchToMultiYearViewLabel: '月と年を選択',
  cancelBtnLabel: 'キャンセル',
  setBtnLabel: '設定',
  rangeFromLabel: '開始',
  rangeToLabel: '終了',
  hour12AMLabel: null,
  hour12PMLabel: null
};

interface LocaleOption {
  code: string;
  name: string;
  flag: string;
  direction: 'ltr' | 'rtl';
  labels: OwlDateTimeLabels;
}

/**
 * Localization & Internationalization Demo
 * Demonstrates multi-language support with RTL languages (Arabic)
 */
@Component({
  selector: 'app-localization',
  imports: [
    ReactiveFormsModule,
    DatePipe,
    OwlDateTime,
    OwlDateTimeTrigger,
    OwlDateTimeInput,
    OwlDateTimeInline
  ],
  template: `
    <div class="demo-container">
      <h2 class="demo-title">🌍 Localization & Internationalization</h2>
      <p class="demo-description">Multi-language support with translated labels and RTL (Right-to-Left) languages.</p>

      <!-- Locale Selector -->
      <section class="demo-section locale-selector">
        <h3>🌍 Select Language</h3>
        <div class="locale-grid">
          @for (locale of locales; track locale.code) {
            <button
              class="locale-button"
              [class.active]="currentLocale() === locale.code"
              (click)="changeLocale(locale.code)">
              <span class="locale-flag">{{ locale.flag }}</span>
              <span class="locale-name">{{ locale.name }}</span>
              @if (locale.direction === 'rtl') {
                <span class="rtl-badge">RTL</span>
              }
            </button>
          }
        </div>
        <div class="current-locale-info">
          <strong>Current Locale:</strong> {{ currentLocale() }}
          <span class="separator">|</span>
          <strong>Direction:</strong> {{ getCurrentDirection() }}
        </div>
      </section>

      <!-- Localized Picker Example -->
      <section class="demo-section" [class.rtl]="getCurrentDirection() === 'rtl'">
        <h3>{{ getCurrentLocaleName() }} - Localized Picker</h3>
        <p class="hint" [dir]="getCurrentDirection()">
          @if (currentLocale() === 'ar') {
            انقر لفتح التقويم مع التسميات المترجمة (إلغاء، تعيين، من، إلى، إلخ)
          } @else if (currentLocale() === 'fr') {
            Cliquez pour ouvrir le calendrier avec les libellés traduits (Annuler, Valider, De, À, etc.)
          } @else if (currentLocale() === 'de') {
            Klicken Sie, um den Kalender mit übersetzten Beschriftungen zu öffnen (Abbrechen, Bestätigen, Von, Bis usw.)
          } @else if (currentLocale() === 'es') {
            Haga clic para abrir el calendario con etiquetas traducidas (Cancelar, Aceptar, Desde, Hasta, etc.)
          } @else if (currentLocale() === 'ja') {
            翻訳されたラベルでカレンダーを開くにはクリックしてください（キャンセル、設定、開始、終了など）
          } @else {
            Click to open calendar with translated labels (Cancel, Set, From, To, etc.)
          }
        </p>
        <div class="input-group" [dir]="getCurrentDirection()">
          <label for="localized-date" [dir]="getCurrentDirection()">
            {{ getDateLabel() }}
          </label>
          <input
            id="localized-date"
            [formControl]="localizedDateControl"
            [owlDateTime]="dt1"
            [owlDateTimeTrigger]="dt1"
            [dir]="getCurrentDirection()"
            [placeholder]="getPlaceholder()">
          <owl-date-time #dt1 />
          @if (localizedDate()) {
            <div class="selected-value" [dir]="getCurrentDirection()">
              <strong>{{ getSelectedLabel() }}</strong>
              {{ localizedDate() | date:'full':undefined:currentLocale() }}
            </div>
          }
        </div>
        <pre class="demo-code"><code>private readonly adapter = inject(DateTimeAdapter);
private readonly intl = inject(OwlDateTimeIntl);

changeLocale(locale: string, labels: OwlDateTimeLabels) &#123;
  this.adapter.setLocale(locale);  // Month and day names, formats
  this.intl.labels.set(labels);    // Buttons and screen reader labels
&#125;

&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [dir]="direction()" [formControl]="date"&gt;
&lt;owl-date-time #picker /&gt;</code></pre>
      </section>

      <!-- Range Picker with Localized Labels -->
      <section class="demo-section" [class.rtl]="getCurrentDirection() === 'rtl'">
        <h3>📊 Range Picker - Localized "From" & "To" Labels</h3>
        <p class="hint" [dir]="getCurrentDirection()">
          {{ getRangeHint() }}
        </p>
        <div class="input-group" [dir]="getCurrentDirection()">
          <label for="localized-range" [dir]="getCurrentDirection()">
            {{ getRangeLabel() }}
          </label>
          <input
            id="localized-range"
            [formControl]="rangeDateControl"
            [selectMode]="'range'"
            [owlDateTime]="dt2"
            [owlDateTimeTrigger]="dt2"
            [dir]="getCurrentDirection()"
            [placeholder]="getRangePlaceholder()">
          <owl-date-time #dt2 />
          @let range = rangeDate() ?? [];
          @if (range[0]) {
            <div class="range-result" [dir]="getCurrentDirection()">
              <div class="range-item">
                <span class="range-label">{{ getFromLabel() }}</span>
                <span class="range-value">{{ range[0] | date:'medium':undefined:currentLocale() }}</span>
              </div>
              @if (range[1]) {
                <div class="range-item">
                  <span class="range-label">{{ getToLabel() }}</span>
                  <span class="range-value">{{ range[1] | date:'medium':undefined:currentLocale() }}</span>
                </div>
              }
            </div>
          }
        </div>
        <pre class="demo-code"><code>// AM and PM are the ones of the locale (ص and م for ar), the labels replace them
intl.labels.update(labels =&gt; (&#123; ...labels, rangeFromLabel: 'Du', rangeToLabel: 'Au' &#125;));

&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" selectMode="range" [formControl]="range"&gt;
&lt;owl-date-time #picker /&gt;</code></pre>
      </section>

      <!-- DateTime with 12-hour format -->
      <section class="demo-section" [class.rtl]="getCurrentDirection() === 'rtl'">
        <h3>⏰ DateTime - Localized AM/PM Labels</h3>
        <p class="hint" [dir]="getCurrentDirection()">
          {{ getTimeHint() }}
        </p>
        <div class="input-group" [dir]="getCurrentDirection()">
          <label for="localized-date-time" [dir]="getCurrentDirection()">
            {{ getDateTimeLabel() }}
          </label>
          <input
            id="localized-date-time"
            [formControl]="dateTimeControl"
            [owlDateTime]="dt3"
            [owlDateTimeTrigger]="dt3"
            [dir]="getCurrentDirection()"
            [placeholder]="getDateTimePlaceholder()">
          <owl-date-time
            #dt3
            [pickerType]="'both'"
            [hour12Timer]="true" />
          @if (dateTime()) {
            <div class="selected-value" [dir]="getCurrentDirection()">
              <strong>{{ getSelectedLabel() }}</strong>
              {{ dateTime() | date:'full':undefined:currentLocale() }}
            </div>
          }
        </div>
        <pre class="demo-code"><code>intl.labels.update(labels =&gt; (&#123; ...labels, hour12AMLabel: 'du matin', hour12PMLabel: 'du soir' &#125;));

&lt;input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [formControl]="dateTime"&gt;
&lt;owl-date-time #picker pickerType="both" hour12Timer /&gt;</code></pre>
      </section>

      <!-- Inline Calendar Comparison -->
      <section class="demo-section">
        <h3>📅 Inline Calendar Comparison</h3>
        <div class="inline-comparison">
          <div class="inline-card">
            <h4>🇺🇸 English</h4>
            <owl-date-time-inline
              [formControl]="comparisonDate1Control"
              [pickerType]="'calendar'" />
          </div>
          <div class="inline-card">
            <h4>{{ getCurrentLocaleName() }}</h4>
            <div [dir]="getCurrentDirection()">
              <owl-date-time-inline
                [formControl]="comparisonDate2Control"
                [pickerType]="'calendar'" />
            </div>
          </div>
        </div>
        <pre class="demo-code"><code>&lt;!-- The calendar follows the locale of the adapter, dir puts it right to left --&gt;
&lt;div [dir]="direction()"&gt;
  &lt;owl-date-time-inline pickerType="calendar" [formControl]="date" /&gt;
&lt;/div&gt;</code></pre>
      </section>

      <!-- Label Reference Table -->
      <section class="demo-section">
        <h3>📖 Current Locale Labels (OwlDateTimeIntl)</h3>
        <div class="labels-table">
          <div class="label-row">
            <div class="label-key">Cancel Button:</div>
            <div class="label-value">{{ currentLabels().cancelBtnLabel }}</div>
          </div>
          <div class="label-row">
            <div class="label-key">Set Button:</div>
            <div class="label-value">{{ currentLabels().setBtnLabel }}</div>
          </div>
          <div class="label-row">
            <div class="label-key">Range From:</div>
            <div class="label-value">{{ currentLabels().rangeFromLabel }}</div>
          </div>
          <div class="label-row">
            <div class="label-key">Range To:</div>
            <div class="label-value">{{ currentLabels().rangeToLabel }}</div>
          </div>
          <div class="label-row">
            <div class="label-key">AM Label:</div>
            <div class="label-value">{{ currentLabels().hour12AMLabel ?? 'of the locale' }}</div>
          </div>
          <div class="label-row">
            <div class="label-key">PM Label:</div>
            <div class="label-value">{{ currentLabels().hour12PMLabel ?? 'of the locale' }}</div>
          </div>
          <div class="label-row">
            <div class="label-key">Previous Month:</div>
            <div class="label-value">{{ currentLabels().prevMonthLabel }}</div>
          </div>
          <div class="label-row">
            <div class="label-key">Next Month:</div>
            <div class="label-value">{{ currentLabels().nextMonthLabel }}</div>
          </div>
        </div>
      </section>

      <!-- Configuration Guide -->
      <section class="demo-section">
        <h3>⚙️ Configuration Guide</h3>

        <div class="config-card">
          <h4>Step 1: Create Custom Label Class</h4>
          <pre><code>import &#123; Injectable, signal &#125; from '&#64;angular/core';
import &#123; OwlDateTimeIntl, OWL_DATE_TIME_DEFAULT_LABELS &#125; from '&#64;dintecom/ngx-datetime-picker';

&#64;Injectable()
export class FrenchIntl extends OwlDateTimeIntl &#123;
  override readonly labels = signal(&#123;
    ...OWL_DATE_TIME_DEFAULT_LABELS,
    cancelBtnLabel: 'Annuler',
    setBtnLabel: 'Valider',
    rangeFromLabel: 'De',
    rangeToLabel: 'À',
    prevMonthLabel: 'Mois précédent',
    nextMonthLabel: 'Mois suivant',
    // ... other labels
  &#125;);
&#125;

// Or change the labels while the application runs: they are a signal,
// the pickers show the new ones at once
inject(OwlDateTimeIntl).labels.update(labels => (&#123; ...labels, cancelBtnLabel: 'Annuler' &#125;));</code></pre>
        </div>

        <div class="config-card">
          <h4>Step 2: Provide in Component or Module</h4>
          <pre><code>// In component
&#64;Component(&#123;
  providers: [
    &#123; provide: OwlDateTimeIntl, useClass: FrenchIntl &#125;
  ]
&#125;)

// Or globally in main.ts
bootstrapApplication(App, &#123;
  providers: [
    provideOwlNativeDateTime(),
    &#123; provide: OwlDateTimeIntl, useClass: FrenchIntl &#125;
  ]
&#125;);</code></pre>
        </div>

        <div class="config-card">
          <h4>Step 3: Register Angular Locales</h4>
          <pre><code>import &#123; registerLocaleData &#125; from '&#64;angular/common';
import localeFr from '&#64;angular/common/locales/fr';

// Register locale for DatePipe formatting
registerLocaleData(localeFr, 'fr');

// Then use 'fr' as third parameter in DatePipe
// Example: date:'full':undefined:'fr'</code></pre>
        </div>

        <div class="config-card">
          <h4>Available Label Properties</h4>
          <div class="properties-grid">
            <div class="property-item"><code>cancelBtnLabel</code> - Cancel button text</div>
            <div class="property-item"><code>setBtnLabel</code> - Set/Confirm button text</div>
            <div class="property-item"><code>rangeFromLabel</code> - Range start label</div>
            <div class="property-item"><code>rangeToLabel</code> - Range end label</div>
            <div class="property-item"><code>hour12AMLabel</code> - AM label, null takes the one of the locale</div>
            <div class="property-item"><code>hour12PMLabel</code> - PM label, null takes the one of the locale</div>
            <div class="property-item"><code>prevMonthLabel</code> - Previous month aria-label</div>
            <div class="property-item"><code>nextMonthLabel</code> - Next month aria-label</div>
            <div class="property-item"><code>prevYearLabel</code> - Previous year aria-label</div>
            <div class="property-item"><code>nextYearLabel</code> - Next year aria-label</div>
            <div class="property-item"><code>switchToMonthViewLabel</code> - Switch view aria-label</div>
            <div class="property-item"><code>switchToMultiYearViewLabel</code> - Multi-year view label</div>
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
      border-left: 4px solid #ff5722;
    }

    .demo-section.rtl {
      border-left: none;
      border-right: 4px solid #ff5722;
    }

    h3 {
      margin-top: 0;
      color: #333;
      font-size: 1.3rem;
    }

    h4 {
      color: #555;
      font-size: 1.1rem;
      margin-top: 0;
      margin-bottom: 0.75rem;
    }

    .hint {
      color: #666;
      font-size: 0.9rem;
      font-style: italic;
      margin-bottom: 1rem;
      padding: 0.5rem;
      background: #fff;
      border-left: 3px solid #ff5722;
      border-radius: 2px;
    }

    .hint[dir="rtl"] {
      border-left: none;
      border-right: 3px solid #ff5722;
    }

    .locale-selector {
      background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
      border-left-color: #ff9800;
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

    .input-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-bottom: 1rem;
    }

    .input-group[dir="rtl"] {
      text-align: right;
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
      border-color: #ff5722;
    }

    .selected-value {
      padding: 0.75rem;
      background: #ffebee;
      border-radius: 4px;
      font-size: 0.9rem;
      color: #b71c1c;
    }

    .range-result {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      padding: 0.75rem;
      background: #fff3e0;
      border-radius: 4px;
    }

    .range-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.5rem;
      background: white;
      border-radius: 4px;
    }

    .range-label {
      font-weight: 600;
      color: #e65100;
    }

    .range-value {
      color: #333;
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
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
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
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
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

    .config-card {
      background: white;
      padding: 1.5rem;
      border-radius: 8px;
      margin-bottom: 1.5rem;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }

    .config-card h4 {
      margin-top: 0;
      color: #ff5722;
      font-size: 1.1rem;
      margin-bottom: 1rem;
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
      font-size: 0.9rem;
      line-height: 1.6;
    }

    /* Inline code: the code blocks in pre have their own style */
    :not(pre) > code {
      background: #fff3e0;
      padding: 0.2rem 0.4rem;
      border-radius: 3px;
      color: #e65100;
      font-family: 'Courier New', monospace;
      font-size: 0.9rem;
    }

    .properties-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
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
  `]
})
export class Localization {
  private dateAdapter = inject(DateTimeAdapter<Date>);
  private intl = inject(OwlDateTimeIntl);

  currentLocale = signal<string>('en-US');

  readonly localizedDateControl = new FormControl<Date | null>(null);
  readonly localizedDate = toSignal(this.localizedDateControl.valueChanges, {
    initialValue: this.localizedDateControl.value
  });
  readonly rangeDateControl = new FormControl<Date[] | null>(null);
  readonly rangeDate = toSignal(this.rangeDateControl.valueChanges, {
    initialValue: this.rangeDateControl.value
  });
  readonly dateTimeControl = new FormControl<Date | null>(null);
  readonly dateTime = toSignal(this.dateTimeControl.valueChanges, {
    initialValue: this.dateTimeControl.value
  });
  readonly comparisonDate1Control = new FormControl<Date | null>(new Date());
  readonly comparisonDate1 = toSignal(this.comparisonDate1Control.valueChanges, {
    initialValue: this.comparisonDate1Control.value
  });
  readonly comparisonDate2Control = new FormControl<Date | null>(new Date());
  readonly comparisonDate2 = toSignal(this.comparisonDate2Control.valueChanges, {
    initialValue: this.comparisonDate2Control.value
  });

  locales: LocaleOption[] = [
    { code: 'en-US', name: 'English (US)', flag: '🇺🇸', direction: 'ltr', labels: ENGLISH_LABELS },
    { code: 'ar', name: 'العربية (Arabic)', flag: '🇸🇦', direction: 'rtl', labels: ARABIC_LABELS },
    { code: 'fr', name: 'Français (French)', flag: '🇫🇷', direction: 'ltr', labels: FRENCH_LABELS },
    { code: 'de', name: 'Deutsch (German)', flag: '🇩🇪', direction: 'ltr', labels: GERMAN_LABELS },
    { code: 'es', name: 'Español (Spanish)', flag: '🇪🇸', direction: 'ltr', labels: SPANISH_LABELS },
    { code: 'ja', name: '日本語 (Japanese)', flag: '🇯🇵', direction: 'ltr', labels: JAPANESE_LABELS }
  ];

  /** The labels of the current language */
  readonly currentLabels = computed(
    () => (this.locales.find(l => l.code === this.currentLocale()) ?? this.locales[0]).labels
  );

  changeLocale(localeCode: string) {
    this.currentLocale.set(localeCode);

    // Update DateTimeAdapter locale
    this.dateAdapter.setLocale(localeCode);

    // The labels are signals: the pickers show the new ones at once
    this.intl.labels.set(this.currentLabels());
  }

  getCurrentDirection(): 'ltr' | 'rtl' {
    const locale = this.locales.find(l => l.code === this.currentLocale());
    return locale?.direction || 'ltr';
  }

  getCurrentLocaleName(): string {
    const locale = this.locales.find(l => l.code === this.currentLocale());
    return locale?.name || 'English (US)';
  }

  getDateLabel(): string {
    const labels: Record<string, string> = {
      'en-US': 'Select date:',
      'ar': 'اختر التاريخ:',
      'fr': 'Sélectionnez une date:',
      'de': 'Datum auswählen:',
      'es': 'Seleccionar fecha:',
      'ja': '日付を選択:'
    };
    return labels[this.currentLocale()] || labels['en-US'];
  }

  getPlaceholder(): string {
    const labels: Record<string, string> = {
      'en-US': 'Choose date',
      'ar': 'اختر التاريخ',
      'fr': 'Choisir une date',
      'de': 'Datum wählen',
      'es': 'Elegir fecha',
      'ja': '日付を選択'
    };
    return labels[this.currentLocale()] || labels['en-US'];
  }

  getSelectedLabel(): string {
    const labels: Record<string, string> = {
      'en-US': 'Selected: ',
      'ar': 'المحدد: ',
      'fr': 'Sélectionné: ',
      'de': 'Ausgewählt: ',
      'es': 'Seleccionado: ',
      'ja': '選択済み: '
    };
    return labels[this.currentLocale()] || labels['en-US'];
  }

  getRangeLabel(): string {
    const labels: Record<string, string> = {
      'en-US': 'Select date range:',
      'ar': 'اختر نطاق التاريخ:',
      'fr': 'Sélectionnez une plage de dates:',
      'de': 'Datumsbereich auswählen:',
      'es': 'Seleccionar rango de fechas:',
      'ja': '日付範囲を選択:'
    };
    return labels[this.currentLocale()] || labels['en-US'];
  }

  getRangePlaceholder(): string {
    const labels: Record<string, string> = {
      'en-US': 'Choose date range',
      'ar': 'اختر نطاق التاريخ',
      'fr': 'Choisir une plage',
      'de': 'Bereich wählen',
      'es': 'Elegir rango',
      'ja': '範囲を選択'
    };
    return labels[this.currentLocale()] || labels['en-US'];
  }

  getRangeHint(): string {
    const labels: Record<string, string> = {
      'en-US': 'Notice the "From" and "To" labels are translated',
      'ar': 'لاحظ أن تسميات "من" و "إلى" مترجمة',
      'fr': 'Remarquez que les libellés "De" et "À" sont traduits',
      'de': 'Beachten Sie, dass die Beschriftungen "Von" und "Bis" übersetzt sind',
      'es': 'Observe que las etiquetas "Desde" y "Hasta" están traducidas',
      'ja': '「開始」と「終了」のラベルが翻訳されていることに注意してください'
    };
    return labels[this.currentLocale()] || labels['en-US'];
  }

  getFromLabel(): string {
    return this.currentLabels().rangeFromLabel;
  }

  getToLabel(): string {
    return this.currentLabels().rangeToLabel;
  }

  getDateTimeLabel(): string {
    const labels: Record<string, string> = {
      'en-US': 'Select date and time:',
      'ar': 'اختر التاريخ والوقت:',
      'fr': 'Sélectionnez date et heure:',
      'de': 'Datum und Uhrzeit auswählen:',
      'es': 'Seleccionar fecha y hora:',
      'ja': '日時を選択:'
    };
    return labels[this.currentLocale()] || labels['en-US'];
  }

  getDateTimePlaceholder(): string {
    const labels: Record<string, string> = {
      'en-US': 'Choose date and time',
      'ar': 'اختر التاريخ والوقت',
      'fr': 'Choisir date et heure',
      'de': 'Datum und Uhrzeit wählen',
      'es': 'Elegir fecha y hora',
      'ja': '日時を選択'
    };
    return labels[this.currentLocale()] || labels['en-US'];
  }

  getTimeHint(): string {
    const labels: Record<string, string> = {
      'en-US': 'AM/PM labels are translated for each locale',
      'ar': 'تسميات ص/م مترجمة لكل لغة',
      'fr': 'Les libellés AM/PM sont traduits pour chaque locale',
      'de': 'AM/PM-Beschriftungen sind für jedes Gebietsschema übersetzt',
      'es': 'Las etiquetas AM/PM están traducidas para cada configuración regional',
      'ja': 'AM/PMラベルは各ロケールに翻訳されています'
    };
    return labels[this.currentLocale()] || labels['en-US'];
  }
}
