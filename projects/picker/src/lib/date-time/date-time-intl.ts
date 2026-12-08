import { Injectable, signal } from '@angular/core';

/** The labels of the picker, see OwlDateTimeIntl */
export interface OwlDateTimeLabels {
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
    /** A label for the hour12 button (AM), null takes the one of the locale */
    hour12AMLabel: string | null;
    /** A label for the hour12 button (PM), null takes the one of the locale */
    hour12PMLabel: string | null;
}

/** The labels in English, the default ones of OwlDateTimeIntl. AM and PM are the ones of the locale. */
export const OWL_DATE_TIME_DEFAULT_LABELS: OwlDateTimeLabels = {
    upSecondLabel: 'Add a second',
    downSecondLabel: 'Minus a second',
    upMinuteLabel: 'Add a minute',
    downMinuteLabel: 'Minus a minute',
    upHourLabel: 'Add a hour',
    downHourLabel: 'Minus a hour',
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
    hour12AMLabel: null,
    hour12PMLabel: null
};

/**
 * The labels of the picker. They are a signal: the picker shows a change of them at once.
 *
 * Give other labels with a subclass, on any level:
 * ```typescript
 * class FrenchIntl extends OwlDateTimeIntl {
 *     override readonly labels = signal({ ...OWL_DATE_TIME_DEFAULT_LABELS, cancelBtnLabel: 'Annuler' });
 * }
 * // providers: [{ provide: OwlDateTimeIntl, useClass: FrenchIntl }]
 * ```
 * Change them while the application runs, e.g. with the language:
 * `intl.labels.set(FRENCH_LABELS)`, or `intl.labels.update(labels => ({ ...labels, cancelBtnLabel: 'Annuler' }))`.
 */
@Injectable({ providedIn: 'root' })
export class OwlDateTimeIntl {
    /** The labels of the picker */
    readonly labels = signal<OwlDateTimeLabels>(OWL_DATE_TIME_DEFAULT_LABELS);
}
