import { CdkTrapFocus } from '@angular/cdk/a11y';
import {
    afterNextRender,
    AfterViewInit,
    AnimationCallbackEvent,
    Component,
    computed,
    ElementRef,
    inject,
    OnDestroy,
    OnInit,
    signal,
    viewChild,
    ViewEncapsulation,
} from '@angular/core';
import { Subject } from 'rxjs';
import {
    clampFields,
    compareFields,
    differenceInDays,
    isSameDay,
    isSameFields,
    NgxDateTimeFields,
    startOfDay,
    withTimeOf,
} from '../utils/date-fields';
import { injectDateTimeAdapter } from './adapters/date-time-adapter';
import { NgxCalendar } from './calendar';
import {
    adapterLocale,
    currentFields,
    existingFields,
    isDateSelectable,
    NGX_EDITED_DATE,
    NgxDateTimeBase,
    rangeEnds,
} from './date-time-base';
import { NgxDateTimeIntl } from './date-time-intl';
import { NgxTimer } from './timer';

/** The min and the max that maxRange gives: null is no bound */
type Bounds = readonly [NgxDateTimeFields | null, NgxDateTimeFields | null];

const NO_BOUNDS: Bounds = [null, null];

/** The later of two bounds: null is no bound */
function laterOf(
    first: NgxDateTimeFields | null,
    second: NgxDateTimeFields | null,
): NgxDateTimeFields | null {
    if (first === null || second === null) {
        return first ?? second;
    }
    return compareFields(first, second) >= 0 ? first : second;
}

/** The earlier of two bounds: null is no bound */
function earlierOf(
    first: NgxDateTimeFields | null,
    second: NgxDateTimeFields | null,
): NgxDateTimeFields | null {
    if (first === null || second === null) {
        return first ?? second;
    }
    return compareFields(first, second) <= 0 ? first : second;
}

/**
 * The content of a picker: the calendar, the timer, the range info and the buttons.
 * ngx-date-time shows it in a popup or a dialog, ngx-date-time-inline in its own template.
 */
@Component({
    selector: 'ngx-date-time-container',
    templateUrl: './date-time-container.html',
    styleUrls: ['./date-time-container.scss', './controls.scss'],
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'ngx-dt-container',
        // The popup is a dialog itself. In the dialog mode the CDK dialog has the role and the label, from its config
        '[attr.role]': "isPopup() ? 'dialog' : null",
        '[attr.aria-modal]': "isPopup() ? 'true' : null",
        '[attr.aria-label]': 'isPopup() ? pickerIntl.labels().pickerLabel : null',
        '[class.ngx-dt-popup-container]': 'isPopup()',
        '[class.ngx-dt-dialog-container]': "picker.pickerMode() === 'dialog'",
        '[class.ngx-dt-inline-container]': "picker.pickerMode() === 'inline'",
        '[class.ngx-dt-container-disabled]': 'picker.isDisabled()',
        '[attr.id]': 'picker.id',
        '(animate.enter)': 'onAnimateEnter($event)',
    },
    providers: [
        { provide: NGX_EDITED_DATE, useFactory: () => inject(NgxDateTimeContainer).editedDate },
    ],
    imports: [CdkTrapFocus, NgxCalendar, NgxTimer],
})
export class NgxDateTimeContainer<T> implements OnInit, AfterViewInit, OnDestroy {
    private readonly elmRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly dateTimeAdapter = injectDateTimeAdapter<T>();
    protected readonly pickerIntl = inject(NgxDateTimeIntl);

    /** The picker the container is the content of: ngx-date-time or ngx-date-time-inline */
    protected readonly picker = inject<NgxDateTimeBase<T>>(NgxDateTimeBase);

    protected readonly isPopup = computed(() => this.picker.pickerMode() === 'popup');

    private readonly locale = adapterLocale(this.dateTimeAdapter);

    private readonly calendar = viewChild(NgxCalendar);
    private readonly timer = viewChild(NgxTimer);

    /** The end of the range that the calendar and the timer change: 0 is 'from', 1 is 'to' */
    readonly activeSelectedIndex = signal(0);

    /**
     * The value that the calendar and the timer change: the selected one, or the active end of a range.
     * The picker moment keeps its form: an ISO 8601 string with a time keeps the time.
     */
    readonly editedDate = computed<T | null>(() =>
        this.picker.selectMode() === 'single'
            ? this.picker.editedDate()
            : (this.picker.selecteds()[this.activeSelectedIndex()] ?? this.picker.editedDate()),
    );

    private readonly _pickerMoment = signal<NgxDateTimeFields | null>(null);

    /**
     * The picker moment: the date the calendar shows the period of and the timer shows the time of,
     * the one the keyboard navigation moves. The date and time on the clock, as all the dates of the container.
     */
    readonly pickerMoment = this._pickerMoment.asReadonly();

    /**
     * The bounds that maxRange gives the calendar and the timer, around the other end of the range.
     * The calendar of the range mode takes them for the 'to' it selects after the 'from' only:
     * another day there starts a new range. Its timer changes the active end of a range with both ends.
     */
    protected readonly rangeBounds = computed<{ calendar: Bounds; timer: Bounds }>(() => {
        const mode = this.picker.selectMode();
        if (mode === 'single' || this.picker.maxRange() === null) {
            return { calendar: NO_BOUNDS, timer: NO_BOUNDS };
        }
        const [from, to] = this.selectedEnds();
        const forFrom = (): Bounds =>
            to !== null ? [this.picker.earliestRangeStart(to), null] : NO_BOUNDS;
        const forTo = (): Bounds => {
            const latest = from !== null ? this.picker.latestRangeEnd(from) : null;
            // The picker selects no seconds it does not show: the last time is the start of the last minute
            return [null, latest && this.shownTime(latest)];
        };

        if (mode === 'range') {
            return {
                calendar: to === null ? forTo() : NO_BOUNDS,
                timer: this.activeSelectedIndex() === 0 ? forFrom() : forTo(),
            };
        }
        const bounds = mode === 'rangeFrom' ? forFrom() : forTo();
        return { calendar: bounds, timer: bounds };
    });

    /** The min and the max of the calendar: the ones of the picker, narrowed by maxRange. A picker of times has none */
    protected readonly calendarMin = computed(
        () => laterOf(this.picker.selectableMin(null), this.rangeBounds().calendar[0]),
        { equal: isSameFields },
    );
    protected readonly calendarMax = computed(
        () => earlierOf(this.picker.selectableMax(null), this.rangeBounds().calendar[1]),
        { equal: isSameFields },
    );

    /**
     * The min and the max of the timer: the ones of the picker, narrowed by maxRange.
     * A picker of times has them on the day of the picker moment.
     */
    protected readonly timerMin = computed(
        () => laterOf(this.picker.selectableMin(this.pickerMoment()), this.rangeBounds().timer[0]),
        { equal: isSameFields },
    );
    protected readonly timerMax = computed(
        () =>
            earlierOf(this.picker.selectableMax(this.pickerMoment()), this.rangeBounds().timer[1]),
        { equal: isSameFields },
    );

    /** The times of the range ends, a new day of an end keeps the time of the end */
    private retainStartTime: NgxDateTimeFields | null = null;
    private retainEndTime: NgxDateTimeFields | null = null;

    private readonly hidePicker$ = new Subject<void>();
    private readonly confirmSelected$ = new Subject<void>();
    private readonly beforePickerOpened$ = new Subject<void>();
    private readonly pickerOpened$ = new Subject<void>();

    /** Emits when the picker is to close without confirming the selection */
    readonly hidePickerStream = this.hidePicker$.asObservable();

    /** Emits when the selection is confirmed */
    readonly confirmSelectedStream = this.confirmSelected$.asObservable();

    /** Emits when the enter animation starts: at once when the animations are disabled */
    readonly beforePickerOpenedStream = this.beforePickerOpened$.asObservable();

    /** Emits when the enter animation is done: at once when the animations are disabled */
    readonly pickerOpenedStream = this.pickerOpened$.asObservable();

    /** Whether Angular has run the enter animation: it does not when the animations are disabled */
    private animated = false;

    protected readonly fromFormattedValue = computed(() =>
        this.formatValue(this.selectedEnds()[0]),
    );

    protected readonly toFormattedValue = computed(() => this.formatValue(this.selectedEnds()[1]));

    /**
     * The Cancel and Set buttons are shown in the dialog,
     * and in the popup unless it has the calendar only: a click on a date confirms it there.
     */
    protected get showControlButtons(): boolean {
        return this.picker.pickerMode() !== 'inline' && !this.picker.confirmsOnSelect();
    }

    constructor() {
        // Angular runs the enter animation in the first render, before its read phase.
        // When it has not run by then, the animations are disabled: the picker is open at once.
        afterNextRender({
            read: () => {
                if (!this.animated) {
                    this.beforePickerOpened$.next();
                    this.pickerOpened$.next();
                }
            },
        });
    }

    ngOnInit(): void {
        if (this.picker.selectMode() === 'range') {
            [this.retainStartTime, this.retainEndTime] = this.selectedEnds();
        }

        this.setPickerMoment(this.picker.startFields() ?? currentFields(this.dateTimeAdapter));
        this.activeSelectedIndex.set(this.picker.selectMode() === 'rangeTo' ? 1 : 0);
    }

    ngAfterViewInit(): void {
        this.focusPicker();
    }

    ngOnDestroy(): void {
        // The enter animation ends in a promise. When the container is destroyed before it ends,
        // the completed streams ignore the late event: the picker is not told that it is open.
        this.beforePickerOpened$.complete();
        this.pickerOpened$.complete();
        this.hidePicker$.complete();
        this.confirmSelected$.complete();
    }

    /**
     * Sets the picker moment, clamped between the min and the max. A missing date does not change it.
     * A time that the clock skips when the summer time starts becomes the one the adapter has for it.
     * Without the seconds in the timer, the moment has none: a time that the picker sets has the seconds it shows.
     */
    setPickerMoment(value: NgxDateTimeFields | null): void {
        if (value !== null) {
            const moment = existingFields(
                this.dateTimeAdapter,
                this.shownTime(value),
                this.editedDate(),
            );
            this._pickerMoment.set(
                clampFields(
                    moment,
                    this.picker.selectableMin(moment),
                    this.picker.selectableMax(moment),
                ),
            );
        }
    }

    /**
     * Plays the leave animation of the popup and of the dialog, resolves when it is done.
     * The picker plays it before it removes the container: the overlay goes away with the container at once.
     * Null when there is no leave animation: the animations are disabled, the container has not entered yet,
     * or its duration is 0.
     */
    animateLeave(): Promise<void> | null {
        const element = this.elmRef.nativeElement;
        if (!this.animated || !element.isConnected || typeof element.animate !== 'function') {
            return null;
        }
        const duration = this.parseCssVariableDuration(
            element,
            '--ngx-dt-leave-animation-duration',
        );
        if (duration === 0) {
            return null;
        }
        return element
            .animate([{ opacity: 1 }, { opacity: 0 }], {
                duration: duration ?? 100,
                easing: 'linear',
                fill: 'forwards',
            })
            .finished.then(
                () => undefined,
                () => undefined,
            );
    }

    /** Whether the picker takes the actions of the user: a disabled one does not */
    protected isEnabled(): boolean {
        return !this.picker.isDisabled();
    }

    /** A date is selected in the calendar */
    protected dateSelected(date: NgxDateTimeFields): void {
        if (!this.isEnabled()) {
            return;
        }
        if (this.picker.isInSingleMode) {
            const result = this.dateSelectedInSingleMode(date);
            if (result !== null) {
                this.setPickerMoment(result);
                this.picker.selectFields(result);
            } else if (this.picker.confirmsOnSelect()) {
                // The selected day is clicked again: the picker that a click on a date confirms closes
                this.hidePicker$.next();
            }
            return;
        }

        const result = this.dateSelectedInRangeMode(date);
        if (result !== null) {
            this.setPickerMoment(result[this.activeSelectedIndex()]);
            this.picker.selectFields(result);
        }
    }

    /** A time is selected in the timer */
    protected timeSelected(time: NgxDateTimeFields): void {
        if (!this.isEnabled()) {
            return;
        }
        // The time stays in the range that maxRange leaves for the active end
        this.setPickerMoment(clampFields(time, this.timerMin(), this.timerMax()));
        const moment = this.pickerMoment();

        if (
            moment === null ||
            !isDateSelectable(moment, this.picker.fieldsFilter(), this.timerMin(), this.timerMax())
        ) {
            return;
        }

        if (this.picker.isInSingleMode) {
            this.picker.selectFields(moment);
            return;
        }

        const selecteds = this.selectedEnds();
        if (!this.picker.lazyValidation() && this.isRangeInverted(selecteds)) {
            // 'from' is after 'to', or 'to' is before 'from': both become the same
            selecteds[0] = moment;
            selecteds[1] = moment;
        } else {
            selecteds[this.activeSelectedIndex()] = moment;
        }

        this.retainStartTime = selecteds[0] ?? this.retainStartTime;
        this.retainEndTime = selecteds[1] ?? this.retainEndTime;
        this.picker.selectFields(selecteds);
    }

    protected onCancelClicked(): void {
        this.hidePicker$.next();
    }

    protected onSetClicked(): void {
        if (!this.isEnabled()) {
            return;
        }
        this.checkInvertedRange();

        // Nothing is selected yet: the date the picker shows is, unless it cannot be selected.
        // A selected date is confirmed wherever the calendar has moved to since
        if (this.picker.isInSingleMode && this.picker.selected() === null) {
            const moment = this.pickerMoment();
            // A picker of dates gives the day without a time, as a click on it
            const date =
                moment !== null && this.picker.pickerType() === 'date'
                    ? startOfDay(moment)
                    : moment;
            if (date === null || !this.picker.dateTimeChecker(date)) {
                this.hidePicker$.next();
                return;
            }
            this.picker.selectFields(date);
        }
        this.confirmSelected$.next();
    }

    protected handleClickOnInfoGroup(event: Event, index: number): void {
        if (this.isEnabled()) {
            this.setActiveSelectedIndex(index);
        }
        event.preventDefault();
        event.stopPropagation();
    }

    /** The arrow keys move between the 'from' and the 'to' of the range info, the space activates one */
    protected handleKeydownOnInfoGroup(
        event: KeyboardEvent,
        next: HTMLElement,
        index: number,
    ): void {
        if (!this.isEnabled()) {
            return;
        }
        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowRight':
            case 'ArrowUp':
            case 'ArrowLeft':
                next.focus();
                this.setActiveSelectedIndex(index === 0 ? 1 : 0);
                break;

            case ' ':
                this.setActiveSelectedIndex(index);
                break;

            default:
                return;
        }
        event.preventDefault();
        event.stopPropagation();
    }

    protected onAnimateEnter(event: AnimationCallbackEvent): void {
        this.animated = true;
        this.beforePickerOpened$.next();
        const done = () => {
            this.pickerOpened$.next();
            event.animationComplete();
        };

        const duration = this.parseCssVariableDuration(
            event.target,
            '--ngx-dt-enter-animation-duration',
        );
        if (duration === 0) {
            done();
            return;
        }
        event.target
            .animate(
                [
                    { opacity: 0, transform: 'scaleY(0)' },
                    { opacity: 1, transform: 'scaleY(1)' },
                ],
                {
                    duration: duration ?? 400,
                    easing: 'cubic-bezier(0.25, 0.8, 0.25, 1)',
                    fill: 'forwards',
                },
            )
            .finished.then(done);
    }

    private formatValue(value: NgxDateTimeFields | null): string {
        // The text follows the locale and the calendar
        this.locale();
        return value === null
            ? ''
            : this.dateTimeAdapter.format(
                  value,
                  this.picker.formatString(),
                  this.picker.dateTimeCalendar,
              );
    }

    private setActiveSelectedIndex(index: number): void {
        if (this.picker.selectMode() !== 'range' || this.activeSelectedIndex() === index) {
            return;
        }

        this.activeSelectedIndex.set(index);
        this.setPickerMoment(this.selectedEnds()[index]);
        this.checkInvertedRange();
    }

    /** The date to select in the single mode, null when the selected day is clicked again */
    private dateSelectedInSingleMode(date: NgxDateTimeFields): NgxDateTimeFields | null {
        return isSameDay(date, this.picker.selectedFields())
            ? null
            : this.updateAndCheckCalendarDate(date);
    }

    /** The dates to select in the range modes, null when the date is not selectable */
    private dateSelectedInRangeMode(date: NgxDateTimeFields): (NgxDateTimeFields | null)[] | null {
        const result = this.updateAndCheckCalendarDate(date);
        if (result === null) {
            return null;
        }

        let [from, to] = this.selectedEnds();
        switch (this.picker.selectMode()) {
            case 'range':
                if (from !== null && to === null && differenceInDays(result, from) >= 0) {
                    // The day of 'from' or a day after it: it is the 'to'
                    to = this.withRetainedTime(
                        result,
                        this.retainEndTime ?? this.picker.endFields(),
                    );
                    // On the day of 'from' the time of 'to' may be before it
                    if (compareFields(to, from) < 0) {
                        to = from;
                    }
                    this.activeSelectedIndex.set(1);
                } else {
                    // Otherwise a new range starts
                    from = this.withRetainedTime(
                        result,
                        this.retainStartTime ?? this.picker.startFields(),
                    );
                    to = null;
                    this.activeSelectedIndex.set(0);
                }
                break;

            case 'rangeFrom':
                from = result;
                if (to !== null && compareFields(from, to) > 0) {
                    to = null;
                }
                break;

            case 'rangeTo':
                to = result;
                if (from !== null && compareFields(from, to) > 0) {
                    from = null;
                }
                break;
        }

        return [from, to];
    }

    /** The 'from' and the 'to' selected in the picker: null for an end that is not there, as in an empty range */
    private selectedEnds(): [NgxDateTimeFields | null, NgxDateTimeFields | null] {
        return rangeEnds(this.picker.selectedsFields());
    }

    /** The time as the timer shows it: 0 seconds when it shows none, as a time typed without them */
    private shownTime(fields: NgxDateTimeFields): NgxDateTimeFields {
        return this.picker.showSecondsTimer() ? fields : { ...fields, seconds: 0 };
    }

    /** The day with the time an end of the range had before, between the min and the max */
    private withRetainedTime(
        date: NgxDateTimeFields,
        time: NgxDateTimeFields | null,
    ): NgxDateTimeFields {
        return clampFields(
            time !== null ? withTimeOf(date, this.shownTime(time)) : date,
            this.calendarMin(),
            this.calendarMax(),
        );
    }

    /**
     * The date time of a day of the calendar, null when it is not selectable.
     * A day of the calendar has no time: with the timer shown, it takes the time of the picker moment.
     * With the timer it is clamped to the min or the max on their days: the start of the day of a min
     * that has a time is before the min. A picker of dates takes the whole days of them.
     */
    private updateAndCheckCalendarDate(date: NgxDateTimeFields): NgxDateTimeFields | null {
        const moment = this.pickerMoment();
        const result = clampFields(
            this.picker.pickerType() === 'dateTime' && moment !== null
                ? withTimeOf(date, moment)
                : date,
            this.calendarMin(),
            this.calendarMax(),
        );

        return isDateSelectable(
            result,
            this.picker.fieldsFilter(),
            this.calendarMin(),
            this.calendarMax(),
        )
            ? result
            : null;
    }

    /** Whether the picker moment of the active end is after 'to', or before 'from' */
    private isRangeInverted([from, to]: [
        NgxDateTimeFields | null,
        NgxDateTimeFields | null,
    ]): boolean {
        const moment = this.pickerMoment();
        if (moment === null) {
            return false;
        }
        return this.activeSelectedIndex() === 0
            ? to !== null && compareFields(moment, to) > 0
            : from !== null && compareFields(moment, from) < 0;
    }

    /** With lazyValidation, sets both the 'from' and the 'to' to the picker moment when the range is inverted */
    private checkInvertedRange(): void {
        if (!this.picker.lazyValidation() || !this.picker.isInRangeMode) {
            return;
        }

        if (this.isRangeInverted(this.selectedEnds())) {
            const moment = this.pickerMoment();
            this.picker.selectFields([moment, moment]);
        }
    }

    /** The popup and the dialog take the focus: to the active date, or to the timer when there is no calendar */
    private focusPicker(): void {
        if (this.picker.pickerMode() === 'inline') {
            return;
        }

        const calendar = this.calendar();
        if (calendar) {
            calendar.focusActiveCell();
        } else {
            this.timer()?.focus();
        }
    }

    /** The duration in milliseconds of a CSS variable, undefined when it is not set */
    private parseCssVariableDuration(
        element: Element,
        cssVariableName: string,
    ): number | undefined {
        const text = getComputedStyle(element).getPropertyValue(cssVariableName).trim();
        if (!text) {
            return undefined;
        }

        const value = parseFloat(text);
        if (isNaN(value)) {
            return undefined;
        }
        return text.endsWith('s') && !text.endsWith('ms') ? value * 1000 : value;
    }
}
