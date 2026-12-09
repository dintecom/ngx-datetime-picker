import {
    afterNextRender,
    AfterViewInit,
    AnimationCallbackEvent,
    Component,
    ElementRef,
    inject,
    OnDestroy,
    OnInit,
    signal,
    viewChild
} from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { Subject } from 'rxjs';
import { injectDateTimeAdapter } from './adapter/date-time-adapter';
import { OwlCalendar } from './calendar';
import { OwlDateTimeIntl } from './date-time-intl';
import { OwlDateTimeBase } from './date-time-base';
import { OwlTimer } from './timer';

/**
 * The content of a picker: the calendar, the timer, the range info and the buttons.
 * owl-date-time shows it in a popup or a dialog, owl-date-time-inline in its own template.
 */
@Component({
    selector: 'owl-date-time-container',
    exportAs: 'owlDateTimeContainer',
    templateUrl: './date-time-container.html',
    host: {
        class: 'owl-dt-container',
        '[class.owl-dt-popup-container]': "picker.pickerMode() === 'popup'",
        '[class.owl-dt-dialog-container]': "picker.pickerMode() === 'dialog'",
        '[class.owl-dt-inline-container]': "picker.pickerMode() === 'inline'",
        '[class.owl-dt-container-disabled]': 'picker.isDisabled()',
        '[attr.id]': 'picker.id',
        '(animate.enter)': 'onAnimateEnter($event)'
    },
    imports: [CdkTrapFocus, OwlCalendar, OwlTimer]
})
export class OwlDateTimeContainer<T> implements OnInit, AfterViewInit, OnDestroy {
    private readonly elmRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly dateTimeAdapter = injectDateTimeAdapter<T>();
    protected readonly pickerIntl = inject(OwlDateTimeIntl);

    /** The picker the container is the content of: owl-date-time or owl-date-time-inline */
    protected readonly picker = inject<OwlDateTimeBase<T>>(OwlDateTimeBase);

    private readonly calendar = viewChild(OwlCalendar);
    private readonly timer = viewChild(OwlTimer);

    /** The end of the range that the calendar and the timer change: 0 is 'from', 1 is 'to' */
    readonly activeSelectedIndex = signal(0);

    private readonly _pickerMoment = signal<T | null>(null);

    /**
     * The picker moment: the date the calendar shows the period of and the timer shows the time of,
     * the one the keyboard navigation moves.
     */
    readonly pickerMoment = this._pickerMoment.asReadonly();

    /** The times of the range ends, a new day of an end keeps the time of the end */
    private retainStartTime: T | null = null;
    private retainEndTime: T | null = null;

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

    protected get fromFormattedValue(): string {
        return this.formatValue(this.selectedEnds()[0]);
    }

    protected get toFormattedValue(): string {
        return this.formatValue(this.selectedEnds()[1]);
    }

    /**
     * The Cancel and Set buttons are shown in the dialog,
     * and in the popup unless it has the calendar only: a click on a date confirms it there.
     */
    protected get showControlButtons(): boolean {
        const pickerMode = this.picker.pickerMode();
        return pickerMode === 'dialog' || (pickerMode !== 'inline' && this.picker.pickerType() !== 'calendar');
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
            }
        });
    }

    ngOnInit(): void {
        if (this.picker.selectMode() === 'range') {
            const [from, to] = this.selectedEnds();
            this.retainStartTime = from === null ? null : this.dateTimeAdapter.clone(from);
            this.retainEndTime = to === null ? null : this.dateTimeAdapter.clone(to);
        }

        this.setPickerMoment(this.picker.startDate() ?? this.dateTimeAdapter.now());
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

    /** Sets the picker moment, clamped between the min and the max. A missing date does not change it. */
    setPickerMoment(value: T | null): void {
        if (value !== null) {
            this._pickerMoment.set(
                this.dateTimeAdapter.clampDate(value, this.picker.minDateTime(), this.picker.maxDateTime())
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
        const duration = this.parseCssVariableDuration(element, '--container-leave-animation-duration');
        if (duration === 0) {
            return null;
        }
        return element
            .animate([{ opacity: 1 }, { opacity: 0 }], {
                duration: duration ?? 100,
                easing: 'linear',
                fill: 'forwards'
            })
            .finished.then(
                () => undefined,
                () => undefined
            );
    }

    /** Whether the picker takes the actions of the user: a disabled one does not */
    protected isEnabled(): boolean {
        return !this.picker.isDisabled();
    }

    /** A date is selected in the calendar */
    protected dateSelected(date: T): void {
        if (!this.isEnabled()) {
            return;
        }
        if (this.picker.isInSingleMode) {
            const result = this.dateSelectedInSingleMode(date);
            if (result !== null) {
                this.setPickerMoment(result);
                this.picker.select(result);
            } else if (this.picker.pickerType() === 'calendar') {
                // The selected day is clicked again: the calendar picker closes
                this.hidePicker$.next();
            }
            return;
        }

        const result = this.dateSelectedInRangeMode(date);
        if (result !== null) {
            this.setPickerMoment(result[this.activeSelectedIndex()]);
            this.picker.select(result);
        }
    }

    /** A time is selected in the timer */
    protected timeSelected(time: T): void {
        if (!this.isEnabled()) {
            return;
        }
        this.setPickerMoment(this.dateTimeAdapter.clone(time));
        const moment = this.pickerMoment();

        if (moment === null || !this.picker.dateTimeChecker(moment)) {
            return;
        }

        if (this.picker.isInSingleMode) {
            this.picker.select(moment);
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

        if (selecteds[0] !== null) {
            this.retainStartTime = this.dateTimeAdapter.clone(selecteds[0]);
        }
        if (selecteds[1] !== null) {
            this.retainEndTime = this.dateTimeAdapter.clone(selecteds[1]);
        }
        this.picker.select(selecteds);
    }

    protected onCancelClicked(): void {
        this.hidePicker$.next();
    }

    protected onSetClicked(): void {
        if (!this.isEnabled()) {
            return;
        }
        this.checkInvertedRange();

        const moment = this.pickerMoment();
        if (this.picker.dateTimeChecker(moment)) {
            // Nothing is selected yet: the date the picker shows is
            if (this.picker.isInSingleMode && this.picker.selected() === null && moment !== null) {
                this.picker.select(moment);
            }
            this.confirmSelected$.next();
        } else {
            this.hidePicker$.next();
        }
    }

    protected handleClickOnInfoGroup(event: Event, index: number): void {
        if (this.isEnabled()) {
            this.setActiveSelectedIndex(index);
        }
        event.preventDefault();
        event.stopPropagation();
    }

    /** The arrow keys move between the 'from' and the 'to' of the range info, the space activates one */
    protected handleKeydownOnInfoGroup(event: KeyboardEvent, next: HTMLElement, index: number): void {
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

        const duration = this.parseCssVariableDuration(event.target, '--container-enter-animation-duration');
        if (duration === 0) {
            done();
            return;
        }
        event.target
            .animate(
                [
                    { opacity: 0, transform: 'scaleY(0)' },
                    { opacity: 1, transform: 'scaleY(1)' }
                ],
                {
                    duration: duration ?? 400,
                    easing: 'cubic-bezier(0.25, 0.8, 0.25, 1)',
                    fill: 'forwards'
                }
            )
            .finished.then(done);
    }

    private formatValue(value: T | null): string {
        return value === null ? '' : this.dateTimeAdapter.format(value, this.picker.formatString());
    }

    private setActiveSelectedIndex(index: number): void {
        if (this.picker.selectMode() !== 'range' || this.activeSelectedIndex() === index) {
            return;
        }

        this.activeSelectedIndex.set(index);
        const selected = this.selectedEnds()[index];
        if (selected !== null) {
            this.setPickerMoment(this.dateTimeAdapter.clone(selected));
        }
        this.checkInvertedRange();
    }

    /** The date to select in the single mode, null when the selected day is clicked again */
    private dateSelectedInSingleMode(date: T): T | null {
        return this.dateTimeAdapter.isSameDay(date, this.picker.selected())
            ? null
            : this.updateAndCheckCalendarDate(date);
    }

    /** The dates to select in the range modes, null when the date is not selectable */
    private dateSelectedInRangeMode(date: T): (T | null)[] | null {
        const result = this.updateAndCheckCalendarDate(date);
        if (result === null) {
            return null;
        }

        let [from, to] = this.selectedEnds();
        switch (this.picker.selectMode()) {
            case 'range':
                if (from !== null && to === null && (this.dateTimeAdapter.differenceInCalendarDays(result, from) ?? -1) >= 0) {
                    // The day of 'from' or a day after it: it is the 'to'
                    to = this.withRetainedTime(result, this.retainEndTime ?? this.picker.endDate());
                    // On the day of 'from' the time of 'to' may be before it
                    if (this.dateTimeAdapter.compare(to, from) < 0) {
                        to = from;
                    }
                    this.activeSelectedIndex.set(1);
                } else {
                    // Otherwise a new range starts
                    from = this.withRetainedTime(result, this.retainStartTime ?? this.picker.startDate());
                    to = null;
                    this.activeSelectedIndex.set(0);
                }
                break;

            case 'rangeFrom':
                from = result;
                if (to !== null && this.dateTimeAdapter.compare(from, to) > 0) {
                    to = null;
                }
                break;

            case 'rangeTo':
                to = result;
                if (from !== null && this.dateTimeAdapter.compare(from, to) > 0) {
                    from = null;
                }
                break;
        }

        return [from, to];
    }

    /** The 'from' and the 'to' selected in the picker: null for an end that is not there, as in an empty range */
    private selectedEnds(): [T | null, T | null] {
        const [from = null, to = null] = this.picker.selecteds();
        return [from, to];
    }

    /** The day of the date with the time of another date, the date itself when there is no other one */
    private withTimeOf(date: T, time: T | null): T {
        return time !== null
            ? this.dateTimeAdapter.createDate(
                  this.dateTimeAdapter.getYear(date),
                  this.dateTimeAdapter.getMonth(date),
                  this.dateTimeAdapter.getDate(date),
                  this.dateTimeAdapter.getHours(time),
                  this.dateTimeAdapter.getMinutes(time),
                  this.dateTimeAdapter.getSeconds(time)
              )
            : date;
    }

    /** The day with the time an end of the range had before, between the min and the max */
    private withRetainedTime(date: T, time: T | null): T {
        return this.dateTimeAdapter.clampDate(
            this.withTimeOf(date, time),
            this.picker.minDateTime(),
            this.picker.maxDateTime()
        );
    }

    /**
     * The date time of a day of the calendar, null when it is not selectable.
     * A day of the calendar has no time: with the timer shown, it takes the time of the picker moment.
     * On the day of the min or the max it is clamped to them: the start of the day of a min
     * that has a time is before the min.
     */
    private updateAndCheckCalendarDate(date: T): T | null {
        const result = this.dateTimeAdapter.clampDate(
            this.picker.pickerType() === 'both'
                ? this.withTimeOf(date, this.pickerMoment())
                : this.dateTimeAdapter.clone(date),
            this.picker.minDateTime(),
            this.picker.maxDateTime()
        );

        return this.picker.dateTimeChecker(result) ? result : null;
    }

    /** Whether the picker moment of the active end is after 'to', or before 'from' */
    private isRangeInverted([from, to]: [T | null, T | null]): boolean {
        const moment = this.pickerMoment();
        if (moment === null) {
            return false;
        }
        return this.activeSelectedIndex() === 0
            ? to !== null && this.dateTimeAdapter.compare(moment, to) > 0
            : from !== null && this.dateTimeAdapter.compare(moment, from) < 0;
    }

    /** With lazyValidation, sets both the 'from' and the 'to' to the picker moment when the range is inverted */
    private checkInvertedRange(): void {
        if (!this.picker.lazyValidation() || !this.picker.isInRangeMode) {
            return;
        }

        if (this.isRangeInverted(this.selectedEnds())) {
            const moment = this.pickerMoment();
            this.picker.select([moment, moment]);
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
    private parseCssVariableDuration(element: Element, cssVariableName: string): number | undefined {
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
