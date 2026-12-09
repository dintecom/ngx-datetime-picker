import {
    booleanAttribute,
    Component,
    computed,
    ElementRef,
    Injector,
    afterNextRender,
    inject,
    input,
    linkedSignal,
    model,
    output
} from '@angular/core';
import { OwlDateTimeIntl } from './date-time-intl';
import { injectDateTimeAdapter } from './adapter/date-time-adapter';
import { injectDateTimeFormats } from './adapter/date-time-format';
import {
    dateInput,
    DateView,
    DateViewType,
    firstDayOfWeekInput,
    isDateSelectable,
    SelectMode
} from './date-time-base';
import { OWL_DATE_TIME_OPTIONS } from './options';
import { CdkMonitorFocus } from '@angular/cdk/a11y';
import { OwlMonthView } from './month-view';
import { OwlYearView } from './year-view';
import { OwlMultiYearView } from './multi-year-view';

@Component({
    selector: 'owl-date-time-calendar',
    exportAs: 'owlDateTimeCalendar',
    templateUrl: './calendar.html',
    host: {
        class: 'owl-dt-calendar'
    },
    imports: [CdkMonitorFocus, OwlMonthView, OwlYearView, OwlMultiYearView]
})
export class OwlCalendar<T> {
    private readonly elmRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly pickerIntl = inject(OwlDateTimeIntl);
    private readonly injector = inject(Injector);
    private readonly options = inject(OWL_DATE_TIME_OPTIONS);
    private readonly dateTimeAdapter = injectDateTimeAdapter<T>();
    private readonly toDate = dateInput(this.dateTimeAdapter);
    private readonly dateTimeFormats = injectDateTimeFormats();

    protected readonly DateView = DateView;

    /** The minimum selectable date, its time is dropped. */
    readonly minDate = input<T | null, unknown>(null, { transform: value => this.toDay(value) });

    /** The maximum selectable date, its time is dropped. */
    readonly maxDate = input<T | null, unknown>(null, { transform: value => this.toDay(value) });

    /** The date the calendar shows and the active cell is on */
    readonly pickerMoment = model<T | null>(null);

    /** The currently selected date. */
    readonly selected = input<T | null, unknown>(null, { transform: this.toDate });

    /** The selected dates in the range modes */
    readonly selecteds = input<(T | null)[], unknown[] | null | undefined>([], {
        transform: values => (values ?? []).map(value => this.toDate(value))
    });

    /** Whether a date can be selected */
    readonly dateFilter = input<((date: T) => boolean) | null | undefined>(null);

    /** The first day of week: 0 is Sunday, 6 is Saturday, null takes it from the locale. Global option. */
    readonly firstDayOfWeek = input<number | null, unknown>(this.options.firstDayOfWeek, {
        transform: firstDayOfWeekInput
    });

    /** The select mode of the picker */
    readonly selectMode = input<SelectMode>('single');

    /** The view that the calendar should start in. */
    readonly startView = input<DateViewType>(DateView.MONTH);

    /** Whether to show only the year and multi-year views. */
    readonly yearOnly = input(false, { transform: booleanAttribute });

    /** Whether to show calendar weeks in the calendar. Global option. */
    readonly showCalendarWeeks = input(this.options.showCalendarWeeks, { transform: booleanAttribute });

    /** Whether to show only the multi-year view. */
    readonly multiyearOnly = input(false, { transform: booleanAttribute });

    /** Whether to hide dates in other months at the start or end of the current month. Global option. */
    readonly hideOtherMonths = input(this.options.hideOtherMonths, { transform: booleanAttribute });

    /** Whether the calendar is disabled: it takes no clicks, keys or focus */
    readonly disabled = input(false, { transform: booleanAttribute });

    /** Emits the date the user selected, before selectedChange. The picker emits it as dateSelected. */
    readonly dateClicked = output<T>();

    /** Emits the date selected in the month view, or the month or the year with yearOnly and multiyearOnly */
    readonly selectedChange = output<T>();

    /** Emits the selected year. This doesn't imply a change on the selected date */
    readonly yearSelected = output<T>();

    /** Emits the selected month. This doesn't imply a change on the selected date */
    readonly monthSelected = output<T>();

    /**
     * The view the calendar opens in: the start view, among the views that yearOnly and multiyearOnly allow.
     * yearOnly opens in the year view unless the start view is the multi-year one, multiyearOnly in the multi-year view.
     */
    readonly firstView = computed<DateViewType>(() => {
        const startView = this.startView();
        if (this.multiyearOnly()) {
            return DateView.MULTI_YEARS;
        }
        if (this.yearOnly() && startView === DateView.MONTH) {
            return DateView.YEAR;
        }
        return startView;
    });

    /** The current view, the first view until the user changes it */
    readonly currentView = linkedSignal<DateViewType>(() => this.firstView());

    /** The picker moment as a valid date: today when there is none */
    readonly moment = computed(() => this.toDate(this.pickerMoment()) ?? this.dateTimeAdapter.now());

    readonly isMonthView = computed(() => this.currentView() === DateView.MONTH);

    readonly showControlArrows = computed(() => this.currentView() !== DateView.MULTI_YEARS);

    get periodButtonText(): string {
        return this.isMonthView()
            ? this.dateTimeAdapter.format(this.moment(), this.dateTimeFormats.monthYearLabel)
            : this.dateTimeAdapter.getYearName(this.moment());
    }

    readonly periodButtonLabel = computed(() =>
        this.isMonthView()
            ? this.pickerIntl.labels().switchToMultiYearViewLabel
            : this.pickerIntl.labels().switchToMonthViewLabel
    );

    readonly prevButtonLabel = computed(() => {
        switch (this.currentView()) {
            case DateView.MONTH:
                return this.pickerIntl.labels().prevMonthLabel;
            case DateView.YEAR:
                return this.pickerIntl.labels().prevYearLabel;
            default:
                return null;
        }
    });

    readonly nextButtonLabel = computed(() => {
        switch (this.currentView()) {
            case DateView.MONTH:
                return this.pickerIntl.labels().nextMonthLabel;
            case DateView.YEAR:
                return this.pickerIntl.labels().nextYearLabel;
            default:
                return null;
        }
    });

    /** Whether the previous period button is enabled: the period is not the one of the min date */
    protected readonly prevButtonEnabled = computed(() => {
        const minDate = this.minDate();
        return minDate === null || !this.isSameView(this.moment(), minDate);
    });

    /** Whether the next period button is enabled: the period is not the one of the max date */
    protected readonly nextButtonEnabled = computed(() => {
        const maxDate = this.maxDate();
        return maxDate === null || !this.isSameView(this.moment(), maxDate);
    });

    /** Switch to the given view and move the focus to its active cell */
    setView(view: DateViewType): void {
        this.currentView.set(view);
        // After the next render, when the new view is there. Not in ngAfterViewChecked:
        // a signal refreshes the calendar alone, without the hooks of its OnPush parent.
        this.focusActiveCell();
    }

    toggleViews(): void {
        const view = this.currentView();
        let nextView: DateViewType;
        if (view === DateView.MONTH) {
            nextView = DateView.MULTI_YEARS;
        } else if (this.multiyearOnly()) {
            nextView = DateView.MULTI_YEARS;
        } else if (this.yearOnly()) {
            nextView = view === DateView.YEAR ? DateView.MULTI_YEARS : DateView.YEAR;
        } else {
            nextView = DateView.MONTH;
        }
        this.setView(nextView);
    }

    previousClicked(): void {
        this.pickerMoment.set(this.isMonthView()
            ? this.dateTimeAdapter.addCalendarMonths(this.moment(), -1)
            : this.dateTimeAdapter.addCalendarYears(this.moment(), -1));
    }

    nextClicked(): void {
        this.pickerMoment.set(this.isMonthView()
            ? this.dateTimeAdapter.addCalendarMonths(this.moment(), 1)
            : this.dateTimeAdapter.addCalendarYears(this.moment(), 1));
    }

    dateSelected(date: T): void {
        if (isDateSelectable(this.dateTimeAdapter, date, this.dateFilter(), this.minDate(), this.maxDate())) {
            this.dateClicked.emit(date);
            this.selectedChange.emit(date);
        }
    }

    /** Change the pickerMoment value and switch to a specific view */
    goToDateInView(date: T, view: DateViewType): void {
        this.handlePickerMomentChange(date);
        const multiyearOnly = this.multiyearOnly();
        const yearOnly = this.yearOnly();
        if ((!yearOnly && !multiyearOnly) ||
            (multiyearOnly && (view !== DateView.MONTH && view !== DateView.YEAR)) ||
            (yearOnly && view !== DateView.MONTH)) {
            this.setView(view);
        } else {
            // There is no view of the smaller fields: the picked month is its first day, the picked year is January 1
            const adapter = this.dateTimeAdapter;
            this.dateSelected(adapter.createDateFromFields({
                year: adapter.getYear(date),
                month: multiyearOnly ? undefined : adapter.getMonth(date)
            }));
        }
    }

    /** Moves the picker moment to the date, to the day of the min or the max when it is past them. Its time stays. */
    handlePickerMomentChange(date: T): void {
        const adapter = this.dateTimeAdapter;
        const day = adapter.clampDate(date, this.minDate(), this.maxDate());
        this.pickerMoment.set(
            adapter.isSameDay(day, date)
                ? date
                : adapter.createDate(
                    adapter.getYear(day),
                    adapter.getMonth(day),
                    adapter.getDate(day),
                    adapter.getHours(date),
                    adapter.getMinutes(date),
                    adapter.getSeconds(date)
                )
        );
    }

    /** Moves the focus to the active cell after the next render: the cell of a new view is not there yet */
    focusActiveCell(): void {
        afterNextRender(
            () => this.elmRef.nativeElement.querySelector<HTMLElement>('.owl-dt-calendar-cell-active')?.focus(),
            { injector: this.injector }
        );
    }

    /** Whether the two dates are in the same period of the current view: a month of the month view, a year of the year view */
    private isSameView(date1: T, date2: T): boolean {
        const adapter = this.dateTimeAdapter;
        switch (this.currentView()) {
            case DateView.MONTH:
                return adapter.getYear(date1) === adapter.getYear(date2) && adapter.getMonth(date1) === adapter.getMonth(date2);
            case DateView.YEAR:
                return adapter.getYear(date1) === adapter.getYear(date2);
            default:
                return false;
        }
    }

    /** A valid date without its time */
    private toDay(value: unknown): T | null {
        const date = this.toDate(value);
        return date !== null
            ? this.dateTimeAdapter.createDate(
                this.dateTimeAdapter.getYear(date),
                this.dateTimeAdapter.getMonth(date),
                this.dateTimeAdapter.getDate(date)
            )
            : null;
    }
}
