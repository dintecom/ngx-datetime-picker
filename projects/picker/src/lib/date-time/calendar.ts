import { CdkMonitorFocus } from '@angular/cdk/a11y';
import {
    booleanAttribute,
    Component,
    computed,
    ElementRef,
    inject,
    Injector,
    input,
    linkedSignal,
    model,
    output,
    ViewEncapsulation,
} from '@angular/core';
import {
    clampFields,
    isSameDay,
    NgxDateTimeFields,
    startOfDay,
    withTimeOf,
} from '../utils/date-fields';
import { injectDateTimeAdapter } from './adapters/date-time-adapter';
import { injectDateTimeFormats } from './adapters/date-time-format';
import { focusActiveCell } from './calendar-body';
import { injectDateTimeCalendar } from './calendars/provide-calendar';
import {
    adapterLocale,
    currentFields,
    firstDayOfWeekInput,
    isDateSelectable,
    NgxCalendarView,
    NgxSelectMode,
    warnOfUnsupportedCalendar,
} from './date-time-base';
import { NgxDateTimeIntl } from './date-time-intl';
import { NgxMonthView } from './month-view';
import { NgxMultiYearView } from './multi-year-view';
import { NGX_DATE_TIME_OPTIONS } from './options';
import { NgxYearView } from './year-view';

let nextUniqueId = 0;

/** The day of a bound of the calendar: its time is dropped, no bound is null */
function dayOrNull(value: NgxDateTimeFields | null | undefined): NgxDateTimeFields | null {
    return value ? startOfDay(value) : null;
}

@Component({
    selector: 'ngx-date-time-calendar',
    exportAs: 'ngxDateTimeCalendar',
    templateUrl: './calendar.html',
    styleUrls: ['./calendar.scss', './controls.scss'],
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'ngx-dt-calendar',
    },
    imports: [CdkMonitorFocus, NgxMonthView, NgxYearView, NgxMultiYearView],
})
export class NgxCalendar {
    private readonly elmRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly pickerIntl = inject(NgxDateTimeIntl);
    private readonly injector = inject(Injector);
    private readonly options = inject(NGX_DATE_TIME_OPTIONS);
    private readonly dateTimeAdapter = injectDateTimeAdapter();
    private readonly dateTimeFormats = injectDateTimeFormats();
    private readonly locale = adapterLocale(this.dateTimeAdapter);
    private readonly dateTimeCalendar = injectDateTimeCalendar();

    constructor() {
        warnOfUnsupportedCalendar(this.dateTimeAdapter, this.dateTimeCalendar);
    }

    protected readonly NgxCalendarView = NgxCalendarView;

    /** The id of the element with the period text: it describes the period button and labels the grid of the view */
    protected readonly periodLabelId = `ngx-dt-calendar-period-${nextUniqueId++}`;

    /** The minimum selectable date, its time is dropped. */
    readonly minDate = input<NgxDateTimeFields | null, NgxDateTimeFields | null | undefined>(null, {
        transform: dayOrNull,
    });

    /** The maximum selectable date, its time is dropped. */
    readonly maxDate = input<NgxDateTimeFields | null, NgxDateTimeFields | null | undefined>(null, {
        transform: dayOrNull,
    });

    /**
     * The first and the last day that maxRange of the picker leaves, null for none, their time is dropped.
     * The min and the max have them already: the days show why they cannot be selected.
     */
    readonly rangeMinDate = input<NgxDateTimeFields | null, NgxDateTimeFields | null | undefined>(
        null,
        { transform: dayOrNull },
    );
    readonly rangeMaxDate = input<NgxDateTimeFields | null, NgxDateTimeFields | null | undefined>(
        null,
        { transform: dayOrNull },
    );

    /** The date the calendar shows and the active cell is on */
    readonly pickerMoment = model<NgxDateTimeFields | null>(null);

    /** The currently selected date. */
    readonly selected = input<NgxDateTimeFields | null>(null);

    /** The selected dates in the range modes */
    readonly selecteds = input<
        (NgxDateTimeFields | null)[],
        (NgxDateTimeFields | null)[] | null | undefined
    >([], {
        transform: values => values ?? [],
    });

    /** Whether a date can be selected */
    readonly dateFilter = input<((date: NgxDateTimeFields) => boolean) | null | undefined>(null);

    /** The first day of week: 0 is Sunday, 6 is Saturday, null takes it from the locale. Global option. */
    readonly firstDayOfWeek = input<number | null, unknown>(this.options.firstDayOfWeek, {
        transform: firstDayOfWeekInput,
    });

    /** The select mode of the picker */
    readonly selectMode = input<NgxSelectMode>('single');

    /** The view that the calendar should start in. */
    readonly startView = input<NgxCalendarView>(NgxCalendarView.MONTH);

    /** Whether to show only the year and multi-year views. */
    readonly yearOnly = input(false, { transform: booleanAttribute });

    /** Whether to show calendar weeks in the calendar. Global option. */
    readonly showCalendarWeeks = input(this.options.showCalendarWeeks, {
        transform: booleanAttribute,
    });

    /** Whether to show only the multi-year view. */
    readonly multiYearOnly = input(false, { transform: booleanAttribute });

    /** Whether to hide dates in other months at the start or end of the current month. Global option. */
    readonly hideOtherMonths = input(this.options.hideOtherMonths, { transform: booleanAttribute });

    /** Whether the calendar is disabled: it takes no clicks, keys or focus */
    readonly disabled = input(false, { transform: booleanAttribute });

    /** Emits the date the user selected, before selectedChange. The picker emits it as dateSelected. */
    readonly dateClicked = output<NgxDateTimeFields>();

    /** Emits the date selected in the month view, or the month or the year with yearOnly and multiYearOnly */
    readonly selectedChange = output<NgxDateTimeFields>();

    /** Emits the selected year. This doesn't imply a change on the selected date */
    readonly yearSelected = output<NgxDateTimeFields>();

    /** Emits the selected month. This doesn't imply a change on the selected date */
    readonly monthSelected = output<NgxDateTimeFields>();

    /**
     * The view the calendar opens in: the start view, among the views that yearOnly and multiYearOnly allow.
     * yearOnly opens in the year view unless the start view is the multi-year one, multiYearOnly in the multi-year view.
     */
    private readonly firstView = computed<NgxCalendarView>(() => {
        const startView = this.startView();
        if (this.multiYearOnly()) {
            return NgxCalendarView.MULTI_YEAR;
        }
        if (this.yearOnly() && startView === NgxCalendarView.MONTH) {
            return NgxCalendarView.YEAR;
        }
        return startView;
    });

    /** The current view, the first view until the user changes it */
    readonly currentView = linkedSignal<NgxCalendarView>(() => this.firstView());

    /** The picker moment: the current date and time when there is none */
    readonly moment = computed(() => this.pickerMoment() ?? currentFields(this.dateTimeAdapter));

    protected readonly isMonthView = computed(() => this.currentView() === NgxCalendarView.MONTH);

    protected readonly showControlArrows = computed(
        () => this.currentView() !== NgxCalendarView.MULTI_YEAR,
    );

    /** The month and the year of the month view, the year of the other views */
    protected readonly periodButtonText = computed(() => {
        // The text follows the locale
        this.locale();
        return this.isMonthView()
            ? this.dateTimeAdapter.format(
                  this.moment(),
                  this.dateTimeFormats.monthYearLabel,
                  this.dateTimeCalendar,
              )
            : this.dateTimeAdapter.getYearName(
                  this.dateTimeCalendar.toCalendarDate(this.moment()).year,
                  this.dateTimeCalendar,
              );
    });

    /** Whether the period button switches the view: the calendar of multiYearOnly has one view, the text is no button */
    protected readonly canSwitchViews = computed(() => !this.multiYearOnly());

    /** The name of the period button: the view it switches to, the days or the months, or the years */
    protected readonly periodButtonLabel = computed(() =>
        this.nextView() === NgxCalendarView.MULTI_YEAR
            ? this.pickerIntl.labels().switchToMultiYearViewLabel
            : this.pickerIntl.labels().switchToMonthViewLabel,
    );

    /** The view the period button switches to: the multi-year one from the month view, back from it */
    private readonly nextView = computed<NgxCalendarView>(() => {
        const view = this.currentView();
        if (view === NgxCalendarView.MONTH || this.multiYearOnly()) {
            return NgxCalendarView.MULTI_YEAR;
        }
        if (this.yearOnly()) {
            return view === NgxCalendarView.YEAR
                ? NgxCalendarView.MULTI_YEAR
                : NgxCalendarView.YEAR;
        }
        return NgxCalendarView.MONTH;
    });

    protected readonly prevButtonLabel = computed(() => {
        switch (this.currentView()) {
            case NgxCalendarView.MONTH:
                return this.pickerIntl.labels().prevMonthLabel;
            case NgxCalendarView.YEAR:
                return this.pickerIntl.labels().prevYearLabel;
            default:
                return null;
        }
    });

    protected readonly nextButtonLabel = computed(() => {
        switch (this.currentView()) {
            case NgxCalendarView.MONTH:
                return this.pickerIntl.labels().nextMonthLabel;
            case NgxCalendarView.YEAR:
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
    setView(view: NgxCalendarView): void {
        this.currentView.set(view);
        // After the next render, when the new view is there. Not in ngAfterViewChecked:
        // a signal refreshes the calendar alone, without the hooks of its OnPush parent.
        this.focusActiveCell();
    }

    protected toggleViews(): void {
        this.setView(this.nextView());
    }

    protected previousClicked(): void {
        this.pickerMoment.set(
            this.dateTimeCalendar[this.isMonthView() ? 'addMonths' : 'addYears'](this.moment(), -1),
        );
    }

    protected nextClicked(): void {
        this.pickerMoment.set(
            this.dateTimeCalendar[this.isMonthView() ? 'addMonths' : 'addYears'](this.moment(), 1),
        );
    }

    protected dateSelected(date: NgxDateTimeFields): void {
        if (isDateSelectable(date, this.dateFilter(), this.minDate(), this.maxDate())) {
            this.dateClicked.emit(date);
            this.selectedChange.emit(date);
        }
    }

    /** Change the pickerMoment value and switch to a specific view */
    goToDateInView(date: NgxDateTimeFields, view: NgxCalendarView): void {
        this.handlePickerMomentChange(date);
        if (this.hasView(view)) {
            this.setView(view);
        } else {
            // There is no view of the smaller fields: the picked month or year is its first day
            const calendar = this.dateTimeCalendar;
            this.dateSelected(
                this.multiYearOnly()
                    ? calendar.startOfYear(calendar.toCalendarDate(date).year)
                    : calendar.startOfMonth(date),
            );
        }
    }

    /** Moves the picker moment to the date, to the day of the min or the max when it is past them. Its time stays. */
    protected handlePickerMomentChange(date: NgxDateTimeFields): void {
        const day = clampFields(date, this.minDate(), this.maxDate());
        this.pickerMoment.set(isSameDay(day, date) ? date : withTimeOf(day, date));
    }

    /** Moves the focus to the active cell after the next render: the cell of a new view is not there yet */
    focusActiveCell(): void {
        focusActiveCell(this.elmRef.nativeElement, this.injector);
    }

    /** Whether the calendar has the view: yearOnly has no month view, multiYearOnly alone only the multi-year view */
    private hasView(view: NgxCalendarView): boolean {
        switch (view) {
            case NgxCalendarView.MONTH:
                return !this.yearOnly() && !this.multiYearOnly();
            case NgxCalendarView.YEAR:
                return this.yearOnly() || !this.multiYearOnly();
            default:
                return true;
        }
    }

    /** Whether the two dates are in the same period of the current view: a month of the month view, a year of the year view */
    private isSameView(date1: NgxDateTimeFields, date2: NgxDateTimeFields): boolean {
        const first = this.dateTimeCalendar.toCalendarDate(date1);
        const second = this.dateTimeCalendar.toCalendarDate(date2);
        switch (this.currentView()) {
            case NgxCalendarView.MONTH:
                return first.year === second.year && first.month === second.month;
            case NgxCalendarView.YEAR:
                return first.year === second.year;
            default:
                return false;
        }
    }
}
