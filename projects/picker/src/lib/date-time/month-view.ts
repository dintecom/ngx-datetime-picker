import {
    booleanAttribute,
    Component,
    computed,
    inject,
    input,
    output,
    viewChild
} from '@angular/core';
import {
    CalendarCell,
    OwlCalendarBody
} from './calendar-body';
import { injectDateTimeAdapter } from './adapter/date-time-adapter';
import { injectDateTimeFormats } from './adapter/date-time-format';
import { adapterLocale, dateInput, firstDayOfWeekInput, SelectMode } from './date-time-base';
import { OWL_DATE_TIME_OPTIONS } from './options';
import { getFirstDayOfWeek, getMinimalDaysInFirstWeek, getWeekNumber } from '../utils/date-utils';

const DAYS_PER_WEEK = 7;
const WEEKS_PER_VIEW = 6;

@Component({
    selector: 'owl-date-time-month-view',
    exportAs: 'owlMonthView',
    templateUrl: './month-view.html',
    styleUrl: './month-view.scss',
    host: {
        class: 'owl-dt-calendar-view'
    },
    imports: [OwlCalendarBody]
})
export class OwlMonthView<T> {
    private readonly options = inject(OWL_DATE_TIME_OPTIONS);
    private readonly dateTimeAdapter = injectDateTimeAdapter<T>();
    private readonly toDate = dateInput(this.dateTimeAdapter);
    private readonly dateTimeFormats = injectDateTimeFormats();
    private readonly locale = adapterLocale(this.dateTimeAdapter);

    /** Whether to hide dates in other months at the start or end of the current month. Global option. */
    readonly hideOtherMonths = input(this.options.hideOtherMonths, { transform: booleanAttribute });

    /** Whether to show calendar weeks in the calendar. Global option. */
    readonly showCalendarWeeks = input(this.options.showCalendarWeeks, { transform: booleanAttribute });

    /** The first day of a week: Sunday 0 - Saturday 6, null takes it from the locale. Global option. */
    readonly firstDayOfWeek = input<number | null, unknown>(this.options.firstDayOfWeek, {
        transform: firstDayOfWeekInput
    });

    /** The select mode of the picker */
    readonly selectMode = input<SelectMode>('single');

    /** The currently selected date. */
    readonly selected = input<T | null, unknown>(null, { transform: this.toDate });

    /** The selected dates in the range modes */
    readonly selecteds = input<(T | null)[], unknown[] | null | undefined>([], {
        transform: values => (values ?? []).map(value => this.toDate(value))
    });

    /** The date the view shows the month of and the active cell for */
    readonly pickerMoment = input<T, unknown>(this.dateTimeAdapter.now(), {
        transform: value => this.toDate(value) ?? this.dateTimeAdapter.now()
    });

    /** A function used to filter which dates are selectable */
    readonly dateFilter = input<((date: T) => boolean) | null | undefined>(null);

    /** The minimum selectable date. */
    readonly minDate = input<T | null, unknown>(null, { transform: this.toDate });

    /** The maximum selectable date. */
    readonly maxDate = input<T | null, unknown>(null, { transform: this.toDate });

    /** Callback to invoke when a new date is selected */
    readonly selectedChange = output<T>();

    /** Callback to invoke when any date is selected. */
    readonly userSelection = output<void>();

    /** Emits when any date is activated. */
    readonly pickerMomentChange = output<T>();

    /** The body of calendar table */
    readonly calendarBodyElm = viewChild.required(OwlCalendarBody);

    /** The first day of a week used: the input, or the one of the locale */
    readonly weekStart = computed(() => this.firstDayOfWeek() ?? getFirstDayOfWeek(this.locale()));

    readonly weekdays = computed(() => {
        this.locale();
        const longWeekdays = this.dateTimeAdapter.getDayOfWeekNames('long');
        const shortWeekdays = this.dateTimeAdapter.getDayOfWeekNames('short');
        const narrowWeekdays = this.dateTimeAdapter.getDayOfWeekNames('narrow');
        const weekStart = this.weekStart();

        const weekdays = longWeekdays.map((long, i) => ({ long, short: shortWeekdays[i], narrow: narrowWeekdays[i] }));

        return weekdays.slice(weekStart).concat(weekdays.slice(0, weekStart));
    });

    /** The first date of the month the view shows, it changes with the month only */
    private readonly firstDateOfMonth = computed(
        () => {
            const moment = this.pickerMoment();
            return this.dateTimeAdapter.createDate(
                this.dateTimeAdapter.getYear(moment),
                this.dateTimeAdapter.getMonth(moment),
                1
            );
        },
        { equal: (a, b) => this.dateTimeAdapter.isSameDay(a, b) }
    );

    /** The cells of the month and what goes with them */
    private readonly calendar = computed(() => {
        // The labels of the cells follow the locale
        this.locale();
        const firstDateOfMonth = this.firstDateOfMonth();
        const weekStart = this.weekStart();
        const showCalendarWeeks = this.showCalendarWeeks();
        const now = this.dateTimeAdapter.now();

        // the amount of days from the first date of the month
        // if it is < 0, it means the date is in previous month
        const startWeekdayOfMonth = this.dateTimeAdapter.getDay(firstDateOfMonth);
        let daysDiff =
            0 -
            ((startWeekdayOfMonth + (DAYS_PER_WEEK - weekStart)) % DAYS_PER_WEEK);

        // the index of cell that contains the first date of the month
        const firstRowOffset = Math.abs(daysDiff);
        let todayDate: number | null = null;
        const weekNumbers: number[] = [];
        const days: CalendarCell[][] = [];

        for (let i = 0; i < WEEKS_PER_VIEW; i++) {
            const week: CalendarCell[] = [];
            const firstDateOfWeek = this.dateTimeAdapter.addCalendarDays(firstDateOfMonth, daysDiff);
            for (let j = 0; j < DAYS_PER_WEEK; j++) {
                const date = this.dateTimeAdapter.addCalendarDays(firstDateOfMonth, daysDiff);
                week.push(this.createDateCell(date, daysDiff, firstDateOfMonth));
                if (this.dateTimeAdapter.isSameDay(now, date)) {
                    todayDate = daysDiff + 1;
                }
                daysDiff += 1;
            }
            days.push(week);
            if (showCalendarWeeks) {
                // The row is a week of the first day of the view, numbered by the rule of the locale
                weekNumbers.push(getWeekNumber(
                    this.dateTimeAdapter.getYear(firstDateOfWeek),
                    this.dateTimeAdapter.getMonth(firstDateOfWeek),
                    this.dateTimeAdapter.getDate(firstDateOfWeek),
                    this.weekStart(),
                    getMinimalDaysInFirstWeek(this.locale())
                ));
            }
        }

        return { days, todayDate, weekNumbers, firstRowOffset };
    });

    readonly days = computed(() => this.calendar().days);

    /** The date of the month that today falls on. */
    readonly todayDate = computed(() => this.calendar().todayDate);

    /** Week day numbers */
    readonly weekNumbers = computed(() => this.calendar().weekNumbers);

    readonly activeCell = computed(
        () => this.dateTimeAdapter.getDate(this.pickerMoment()) + this.calendar().firstRowOffset - 1
    );

    /**
     * The day numbers of the selected dates in the month.
     * In single mode, it has only one value which represent the selected date
     * In range mode, it would has two values, one for the fromValue and the other for the toValue
     */
    readonly selectedDates = computed<(number | null)[]>(() => {
        const firstDateOfMonth = this.firstDateOfMonth();
        const dayOf = (selected: T | null): number | null => {
            const days = selected && this.dateTimeAdapter.differenceInCalendarDays(selected, firstDateOfMonth);
            return days == null ? null : days + 1;
        };

        if (this.selectMode() === 'single') {
            const day = dayOf(this.selected());
            return day === null ? [] : [day];
        }
        return this.selecteds().map(dayOf);
    });

    selectCalendarCell(cell: CalendarCell): void {
        // Cases in which the date would not be selected
        // 1, the calendar cell is NOT enabled (is NOT valid)
        // 2, the selected date is NOT in current picker's month and the hideOtherMonths is enabled
        if (!cell.enabled || (this.hideOtherMonths() && cell.out)) {
            return;
        }

        this.selectDate(cell.value);
    }

    private selectDate(date: number): void {
        const selected = this.dateTimeAdapter.addCalendarDays(this.firstDateOfMonth(), date - 1);

        this.userSelection.emit();
        this.selectedChange.emit(selected);
    }

    handleCalendarKeydown(event: KeyboardEvent): void {
        const adapter = this.dateTimeAdapter;
        const moment = this.pickerMoment();
        let next: T | undefined;
        switch (event.key) {
            // minus 1 day
            case 'ArrowLeft':
                next = adapter.addCalendarDays(moment, -1);
                break;

            // add 1 day
            case 'ArrowRight':
                next = adapter.addCalendarDays(moment, 1);
                break;

            // minus 1 week
            case 'ArrowUp':
                next = adapter.addCalendarDays(moment, -7);
                break;

            // add 1 week
            case 'ArrowDown':
                next = adapter.addCalendarDays(moment, 7);
                break;

            // move to first day of current month
            case 'Home':
                next = adapter.addCalendarDays(moment, 1 - adapter.getDate(moment));
                break;

            // move to last day of current month
            case 'End':
                next = adapter.addCalendarDays(
                    moment,
                    adapter.getNumDaysInMonth(moment) - adapter.getDate(moment)
                );
                break;

            // minus 1 month (or 1 year)
            case 'PageUp':
                next = event.altKey
                    ? adapter.addCalendarYears(moment, -1)
                    : adapter.addCalendarMonths(moment, -1);
                break;

            // add 1 month (or 1 year)
            case 'PageDown':
                next = event.altKey
                    ? adapter.addCalendarYears(moment, 1)
                    : adapter.addCalendarMonths(moment, 1);
                break;

            // select the pickerMoment
            case 'Enter': {
                const dateFilter = this.dateFilter();
                if (!dateFilter || dateFilter(moment)) {
                    this.selectDate(adapter.getDate(moment));
                    // Selecting may auto-close (and destroy) the picker. Bail out
                    // before focusActiveCell() so we don't schedule render work on
                    // a destroyed view (NG0911). The active cell keeps its focus.
                    event.preventDefault();
                    return;
                }
                break;
            }
            default:
                return;
        }

        if (next) {
            this.pickerMomentChange.emit(next);
        }
        this.focusActiveCell();
        event.preventDefault();
    }

    private createDateCell(date: T, daysDiff: number, firstDateOfMonth: T): CalendarCell {
        // total days of the month
        const daysInMonth = this.dateTimeAdapter.getNumDaysInMonth(firstDateOfMonth);
        const dateName = this.dateTimeAdapter.getDate(date).toString();
        const ariaLabel = this.dateTimeAdapter.format(
            date,
            this.dateTimeFormats.dateA11yLabel
        );

        // check if date is not in current month
        const dayValue = daysDiff + 1;
        const out = dayValue < 1 || dayValue > daysInMonth;
        const cellClass = 'owl-dt-day-' + this.dateTimeAdapter.getDay(date);

        return new CalendarCell(
            dayValue,
            dateName,
            ariaLabel,
            this.isDateEnabled(date),
            out,
            cellClass
        );
    }

    private isDateEnabled(date: T): boolean {
        const dateFilter = this.dateFilter();
        const minDate = this.minDate();
        const maxDate = this.maxDate();
        return (
            !!date &&
            (!dateFilter || dateFilter(date)) &&
            (!minDate || this.dateTimeAdapter.compare(date, minDate) >= 0) &&
            (!maxDate || this.dateTimeAdapter.compare(date, maxDate) <= 0)
        );
    }

    private focusActiveCell() {
        this.calendarBodyElm().focusActiveCell();
    }
}
