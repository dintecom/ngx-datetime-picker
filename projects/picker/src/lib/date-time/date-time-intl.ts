import { Injectable, signal } from '@angular/core';

/** The labels of the picker, see NgxDateTimeIntl */
export interface NgxDateTimeLabels {
    /** The name of the popup and of the dialog of the picker (used by screen readers). */
    pickerLabel: string;
    /** A label for the up second button (used by screen readers). */
    upSecondLabel: string;
    /** A label for the down second button (used by screen readers). */
    downSecondLabel: string;
    /** A label for the up minute button (used by screen readers). */
    upMinuteLabel: string;
    /** A label for the down minute button (used by screen readers). */
    downMinuteLabel: string;
    /** A label for the up hour button (used by screen readers). */
    upHourLabel: string;
    /** A label for the down hour button (used by screen readers). */
    downHourLabel: string;
    /** A label for the hour input of the timer (used by screen readers). */
    hourInputLabel: string;
    /** A label for the minute input of the timer (used by screen readers). */
    minuteInputLabel: string;
    /** A label for the second input of the timer (used by screen readers). */
    secondInputLabel: string;
    /** A label for the previous month button (used by screen readers). */
    prevMonthLabel: string;
    /** A label for the next month button (used by screen readers). */
    nextMonthLabel: string;
    /** A label for the previous year button (used by screen readers). */
    prevYearLabel: string;
    /** A label for the next year button (used by screen readers). */
    nextYearLabel: string;
    /** A label for the previous multi-year button (used by screen readers), {count} is the number of years. */
    prevMultiYearLabel: string;
    /** A label for the next multi-year button (used by screen readers), {count} is the number of years. */
    nextMultiYearLabel: string;
    /** A label for the 'switch to month view' button (used by screen readers). */
    switchToMonthViewLabel: string;
    /** A label for the 'switch to year view' button (used by screen readers). */
    switchToMultiYearViewLabel: string;
    /** A label for the cancel button */
    cancelBtnLabel: string;
    /** A label for the set button */
    setBtnLabel: string;
    /** A label for the range 'from' in picker info */
    rangeFromLabel: string;
    /** A label for the range 'to' in picker info */
    rangeToLabel: string;
    /** The hint of a day before the min, {date} is the min */
    minDateLabel: string;
    /** The hint of a day after the max, {date} is the max */
    maxDateLabel: string;
    /** The hint of a day before the longest range that ends on the 'to', {date} is its first day */
    maxRangeStartLabel: string;
    /** The hint of a day after the longest range that starts on the 'from', {date} is its last day */
    maxRangeEndLabel: string;
    /** A label for the hour12 button (AM), null takes the one of the locale */
    hour12AMLabel: string | null;
    /** A label for the hour12 button (PM), null takes the one of the locale */
    hour12PMLabel: string | null;
}

/** The labels in English, the default ones of NgxDateTimeIntl. AM and PM are the ones of the locale. */
export const NGX_DATE_TIME_DEFAULT_LABELS: NgxDateTimeLabels = {
    pickerLabel: 'Date and time picker',
    upSecondLabel: 'Add a second',
    downSecondLabel: 'Minus a second',
    upMinuteLabel: 'Add a minute',
    downMinuteLabel: 'Minus a minute',
    upHourLabel: 'Add an hour',
    downHourLabel: 'Minus an hour',
    hourInputLabel: 'Hour',
    minuteInputLabel: 'Minute',
    secondInputLabel: 'Second',
    prevMonthLabel: 'Previous month',
    nextMonthLabel: 'Next month',
    prevYearLabel: 'Previous year',
    nextYearLabel: 'Next year',
    prevMultiYearLabel: 'Previous {count} years',
    nextMultiYearLabel: 'Next {count} years',
    switchToMonthViewLabel: 'Change to month view',
    switchToMultiYearViewLabel: 'Choose month and year',
    cancelBtnLabel: 'Cancel',
    setBtnLabel: 'Set',
    rangeFromLabel: 'From',
    rangeToLabel: 'To',
    minDateLabel: 'Not before {date}',
    maxDateLabel: 'Not after {date}',
    maxRangeStartLabel: 'The longest range starts on {date}',
    maxRangeEndLabel: 'The longest range ends on {date}',
    hour12AMLabel: null,
    hour12PMLabel: null,
};

/**
 * The labels of the picker. They are a signal: the picker shows a change of them at once.
 *
 * Give other labels with a subclass, on any level:
 * ```typescript
 * class FrenchIntl extends NgxDateTimeIntl {
 *     override readonly labels = signal({ ...NGX_DATE_TIME_DEFAULT_LABELS, cancelBtnLabel: 'Annuler' });
 * }
 * // providers: [{ provide: NgxDateTimeIntl, useClass: FrenchIntl }]
 * ```
 * Change them while the application runs, e.g. with the language:
 * `intl.labels.set(FRENCH_LABELS)`, or `intl.labels.update(labels => ({ ...labels, cancelBtnLabel: 'Annuler' }))`.
 */
@Injectable({ providedIn: 'root' })
export class NgxDateTimeIntl {
    /** The labels of the picker */
    readonly labels = signal<NgxDateTimeLabels>(NGX_DATE_TIME_DEFAULT_LABELS);
}
