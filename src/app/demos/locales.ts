import { registerLocaleData } from '@angular/common';
import localeAr from '@angular/common/locales/ar';
import localeDe from '@angular/common/locales/de';
import localeEs from '@angular/common/locales/es';
import localeFr from '@angular/common/locales/fr';
import localeJa from '@angular/common/locales/ja';
import { NgxDateTimeLabels } from '../../../projects/picker/src/public-api';

// The picker does not need the locale data of Angular, the DatePipe of the pages does
registerLocaleData(localeAr, 'ar');
registerLocaleData(localeDe, 'de');
registerLocaleData(localeEs, 'es');
registerLocaleData(localeFr, 'fr');
registerLocaleData(localeJa, 'ja');

// The labels of each language: all of them, so that a switch of the language changes every label

export const ARABIC_LABELS: NgxDateTimeLabels = {
    pickerLabel: 'منتقي التاريخ والوقت',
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
    hour12PMLabel: null,
};

export const FRENCH_LABELS: NgxDateTimeLabels = {
    pickerLabel: "Sélecteur de date et d'heure",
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
    switchToMultiYearViewLabel: "Choisir le mois et l'année",
    cancelBtnLabel: 'Annuler',
    setBtnLabel: 'Valider',
    rangeFromLabel: 'De',
    rangeToLabel: 'À',
    hour12AMLabel: null,
    hour12PMLabel: null,
};

export const GERMAN_LABELS: NgxDateTimeLabels = {
    pickerLabel: 'Datums- und Zeitauswahl',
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
    hour12PMLabel: null,
};

export const SPANISH_LABELS: NgxDateTimeLabels = {
    pickerLabel: 'Selector de fecha y hora',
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
    hour12PMLabel: null,
};

export const JAPANESE_LABELS: NgxDateTimeLabels = {
    pickerLabel: '日付と時刻の選択',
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
    hour12PMLabel: null,
};
