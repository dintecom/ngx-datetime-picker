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
import { adapterLocale, dateInput, firstDayOfWeekInput, isDateSelectable, SelectMode } from './date-time-base';
import { OWL_DATE_TIME_OPTIONS } from './options';
import { getFirstDayOfWeek, getMinimalDaysInFirstWeek, getWeekNumber, localeDigits } from '../utils/date-utils';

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

    /** Whether the view is disabled: it takes no clicks, keys or focus */
    readonly disabled = input(false, { transform: booleanAttribute });

    /** Emits the selected date */
    readonly selectedChange = output<T>();

    /** Emits the date the keyboard moved the active cell to */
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
        const locale = this.locale();
        const adapter = this.dateTimeAdapter;
        const firstDateOfMonth = this.firstDateOfMonth();
        const daysInMonth = adapter.getNumDaysInMonth(firstDateOfMonth);
        const weekStart = this.weekStart();
        const minimalDays = this.showCalendarWeeks() ? getMinimalDaysInFirstWeek(locale) : null;
        const dateNames = adapter.getDateNames();
        const now = adapter.now();

        // The days of the previous month that the first row starts with
        const firstRowOffset = (adapter.getDay(firstDateOfMonth) - weekStart + DAYS_PER_WEEK) % DAYS_PER_WEEK;
        let todayDate: number | null = null;
        const weekNumbers: number[] = [];
        const days: CalendarCell[][] = [];

        // The day of the month of a cell: below 1 in the previous month, above the days of the month in the next one
        let day = 1 - firstRowOffset;
        for (let i = 0; i < WEEKS_PER_VIEW; i++) {
            const week: CalendarCell[] = [];
            for (let j = 0; j < DAYS_PER_WEEK; j++, day++) {
                const date = adapter.addCalendarDays(firstDateOfMonth, day - 1);
                if (j === 0 && minimalDays !== null) {
                    // The row is the week of its first day, numbered by the rule of the locale
                    weekNumbers.push(getWeekNumber(
                        adapter.getYear(date),
                        adapter.getMonth(date),
                        adapter.getDate(date),
                        weekStart,
                        minimalDays
                    ));
                }
                week.push(this.createDateCell(date, day, day < 1 || day > daysInMonth, dateNames));
                if (adapter.isSameDay(now, date)) {
                    todayDate = day;
                }
            }
            days.push(week);
        }

        return { days, todayDate, weekNumbers, firstRowOffset };
    });

    readonly days = computed(() => this.calendar().days);

    /** The date of the month that today falls on. */
    readonly todayDate = computed(() => this.calendar().todayDate);

    /** The numbers of the weeks of the rows, with showCalendarWeeks */
    readonly weekNumbers = computed(() => this.calendar().weekNumbers);

    /** The numbers of the weeks in the digits of the locale */
    protected readonly weekNumberNames = computed(() => {
        const digits = localeDigits(this.locale());
        return this.weekNumbers().map(week => digits.format(week));
    });

    readonly activeCell = computed(
        () => this.dateTimeAdapter.getDate(this.pickerMoment()) + this.calendar().firstRowOffset - 1
    );

    /** The days of the month of the selected dates: one in the single mode, 'from' and 'to' in the range modes */
    readonly selectedDates = computed<(number | null)[]>(() => {
        const firstDateOfMonth = this.firstDateOfMonth();
        const dayOf = (selected: T | null): number | null => {
            const days = selected === null ? null : this.dateTimeAdapter.differenceInCalendarDays(selected, firstDateOfMonth);
            return days === null ? null : days + 1;
        };

        if (this.selectMode() === 'single') {
            const day = dayOf(this.selected());
            return day === null ? [] : [day];
        }
        return this.selecteds().map(dayOf);
    });

    selectCalendarCell(cell: CalendarCell): void {
        // A hidden day of another month is not selected
        if (cell.enabled && !this.disabled() && !(this.hideOtherMonths() && cell.out)) {
            this.selectDate(cell.value);
        }
    }

    private selectDate(date: number): void {
        this.selectedChange.emit(this.dateTimeAdapter.addCalendarDays(this.firstDateOfMonth(), date - 1));
    }

    handleCalendarKeydown(event: KeyboardEvent): void {
        if (this.disabled()) {
            return;
        }
        const adapter = this.dateTimeAdapter;
        const moment = this.pickerMoment();
        let next: T | undefined;
        switch (event.key) {
            case 'ArrowLeft':
                next = adapter.addCalendarDays(moment, -1);
                break;
            case 'ArrowRight':
                next = adapter.addCalendarDays(moment, 1);
                break;
            case 'ArrowUp':
                next = adapter.addCalendarDays(moment, -7);
                break;
            case 'ArrowDown':
                next = adapter.addCalendarDays(moment, 7);
                break;
            case 'Home':
                next = adapter.addCalendarDays(moment, 1 - adapter.getDate(moment));
                break;
            case 'End':
                next = adapter.addCalendarDays(
                    moment,
                    adapter.getNumDaysInMonth(moment) - adapter.getDate(moment)
                );
                break;
            // A month, with Alt a year
            case 'PageUp':
                next = event.altKey
                    ? adapter.addCalendarYears(moment, -1)
                    : adapter.addCalendarMonths(moment, -1);
                break;
            case 'PageDown':
                next = event.altKey
                    ? adapter.addCalendarYears(moment, 1)
                    : adapter.addCalendarMonths(moment, 1);
                break;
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

    /**
     * @param day the day of the month of the date: below 1 or above the days of the month for another month
     * @param out whether the date is of another month
     * @param dateNames the names of the days of the month, in the digits of the locale
     */
    private createDateCell(date: T, day: number, out: boolean, dateNames: string[]): CalendarCell {
        return new CalendarCell(
            day,
            dateNames[this.dateTimeAdapter.getDate(date) - 1],
            this.dateTimeAdapter.format(date, this.dateTimeFormats.dateA11yLabel),
            isDateSelectable(this.dateTimeAdapter, date, this.dateFilter(), this.minDate(), this.maxDate()),
            out,
            'owl-dt-day-' + this.dateTimeAdapter.getDay(date)
        );
    }

    private focusActiveCell() {
        this.calendarBodyElm().focusActiveCell();
    }
}
