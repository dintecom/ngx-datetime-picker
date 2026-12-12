import { Directionality } from '@angular/cdk/bidi';
import {
    booleanAttribute,
    Component,
    computed,
    inject,
    input,
    output,
    viewChild,
    ViewEncapsulation,
} from '@angular/core';
import {
    addDays,
    compareFields,
    differenceInDays,
    getDayOfWeek,
    isSameDay,
    isSameFields,
    NgxDateTimeFields,
    withTimeOf,
} from '../utils/date-fields';
import {
    getFirstDayOfWeek,
    getMinimalDaysInFirstWeek,
    getWeekNumber,
    localeDigits,
} from '../utils/locale-utils';
import { injectDateTimeAdapter } from './adapters/date-time-adapter';
import { injectDateTimeFormats } from './adapters/date-time-format';
import { NgxCalendarBody, NgxCalendarCell } from './calendar-body';
import { injectDateTimeCalendar } from './calendars/provide-calendar';
import {
    adapterLocale,
    currentFields,
    firstDayOfWeekInput,
    isDateSelectable,
    momentInput,
    NgxSelectMode,
} from './date-time-base';
import { NgxDateTimeIntl } from './date-time-intl';
import { NGX_DATE_TIME_OPTIONS } from './options';

const DAYS_PER_WEEK = 7;
const WEEKS_PER_VIEW = 6;

@Component({
    selector: 'ngx-date-time-month-view',
    exportAs: 'ngxMonthView',
    templateUrl: './month-view.html',
    styleUrl: './calendar-view.scss',
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'ngx-dt-calendar-view',
        '[class.ngx-calendar-weeks]': 'showsWeekNumbers()',
    },
    imports: [NgxCalendarBody],
})
export class NgxMonthView {
    private readonly options = inject(NGX_DATE_TIME_OPTIONS);
    private readonly dateTimeCalendar = injectDateTimeCalendar();
    /** The direction of the page: right to left, the left and right arrows swap */
    private readonly dir = inject(Directionality, { optional: true });
    private readonly dateTimeAdapter = injectDateTimeAdapter();
    private readonly dateTimeFormats = injectDateTimeFormats();
    private readonly locale = adapterLocale(this.dateTimeAdapter);
    private readonly pickerIntl = inject(NgxDateTimeIntl);

    /** Whether to hide dates in other months at the start or end of the current month. Global option. */
    readonly hideOtherMonths = input(this.options.hideOtherMonths, { transform: booleanAttribute });

    /** Whether to show calendar weeks in the calendar. Global option. */
    readonly showCalendarWeeks = input(this.options.showCalendarWeeks, {
        transform: booleanAttribute,
    });

    /** Whether the view shows the week numbers: the calendar may have none, see supportsWeekNumbers() */
    protected readonly showsWeekNumbers = computed(
        () => this.showCalendarWeeks() && this.dateTimeCalendar.supportsWeekNumbers(),
    );

    /** The first day of a week: Sunday 0 - Saturday 6, null takes it from the locale. Global option. */
    readonly firstDayOfWeek = input<number | null, unknown>(this.options.firstDayOfWeek, {
        transform: firstDayOfWeekInput,
    });

    /** The select mode of the picker */
    readonly selectMode = input<NgxSelectMode>('single');

    /** The currently selected date. */
    readonly selected = input<NgxDateTimeFields | null>(null);

    /** The selected dates in the range modes */
    readonly selecteds = input<
        (NgxDateTimeFields | null)[],
        (NgxDateTimeFields | null)[] | null | undefined
    >([], {
        transform: values => values ?? [],
    });

    /** The date the view shows the month of and the active cell for, the current one for no date */
    readonly pickerMoment = input<NgxDateTimeFields, NgxDateTimeFields | null | undefined>(
        currentFields(this.dateTimeAdapter),
        { transform: momentInput(this.dateTimeAdapter) },
    );

    /** A function used to filter which dates are selectable */
    readonly dateFilter = input<((date: NgxDateTimeFields) => boolean) | null | undefined>(null);

    /** The minimum selectable date. */
    readonly minDate = input<NgxDateTimeFields | null>(null);

    /** The maximum selectable date. */
    readonly maxDate = input<NgxDateTimeFields | null>(null);

    /**
     * The first and the last date that maxRange leaves around the other end of a range, null for none.
     * The min and the max have them already: they only tell the reason of a day that cannot be selected.
     */
    readonly rangeMinDate = input<NgxDateTimeFields | null>(null);
    readonly rangeMaxDate = input<NgxDateTimeFields | null>(null);

    /** Whether the view is disabled: it takes no clicks, keys or focus */
    readonly disabled = input(false, { transform: booleanAttribute });

    /** The hints of the days before the min and after the max: the same for all of them, in the locale */
    private readonly minDateHint = computed(() => {
        this.locale();
        const labels = this.pickerIntl.labels();
        return this.boundHint(
            this.minDate(),
            this.rangeMinDate(),
            labels.minDateLabel,
            labels.maxRangeStartLabel,
        );
    });
    private readonly maxDateHint = computed(() => {
        this.locale();
        const labels = this.pickerIntl.labels();
        return this.boundHint(
            this.maxDate(),
            this.rangeMaxDate(),
            labels.maxDateLabel,
            labels.maxRangeEndLabel,
        );
    });

    /** The id of the element that labels the grid: the calendar gives the one of its period text */
    readonly labelId = input<string | null>(null);

    /** Emits the selected date */
    readonly selectedChange = output<NgxDateTimeFields>();

    /** Emits the date the keyboard moved the active cell to */
    readonly pickerMomentChange = output<NgxDateTimeFields>();

    /** The body of calendar table */
    private readonly calendarBodyElm = viewChild.required(NgxCalendarBody);

    /** The first day of a week used: the input, or the one of the locale */
    readonly weekStart = computed(() => this.firstDayOfWeek() ?? getFirstDayOfWeek(this.locale()));

    protected readonly weekdays = computed(() => {
        this.locale();
        const longWeekdays = this.dateTimeAdapter.getDayOfWeekNames('long');
        const shortWeekdays = this.dateTimeAdapter.getDayOfWeekNames('short');
        const weekStart = this.weekStart();

        const weekdays = longWeekdays.map((long, i) => ({ long, short: shortWeekdays[i] }));

        return weekdays.slice(weekStart).concat(weekdays.slice(0, weekStart));
    });

    /** The names of the days of the month, in the digits of the locale */
    private readonly dateNames = computed(() => {
        this.locale();
        return this.dateTimeAdapter.getDateNames();
    });

    /** The digits of the locale: the week numbers are written in them */
    private readonly digits = computed(() => localeDigits(this.locale()));

    /** The days that the first week of a year has at least, by the rule of the locale */
    private readonly minimalDaysInFirstWeek = computed(() =>
        getMinimalDaysInFirstWeek(this.locale()),
    );

    /** The first date of the month the view shows, it changes with the month only */
    private readonly firstDateOfMonth = computed(
        () => this.dateTimeCalendar.startOfMonth(this.pickerMoment()),
        {
            equal: isSameDay,
        },
    );

    /** The cells of the month and what goes with them */
    private readonly calendar = computed(() => {
        // The labels of the cells follow the locale
        this.locale();
        const firstDateOfMonth = this.firstDateOfMonth();
        const { year, month } = this.dateTimeCalendar.toCalendarDate(firstDateOfMonth);
        const daysInMonth = this.dateTimeCalendar.getDaysInMonth(year, month);
        const weekStart = this.weekStart();
        const minimalDays = this.showsWeekNumbers() ? this.minimalDaysInFirstWeek() : null;
        const dateNames = this.dateNames();
        const now = currentFields(this.dateTimeAdapter);

        // The days of the previous month that the first row starts with
        const firstRowOffset =
            (getDayOfWeek(firstDateOfMonth) - weekStart + DAYS_PER_WEEK) % DAYS_PER_WEEK;
        const daysInPreviousMonth = this.dateTimeCalendar.toCalendarDate(
            addDays(firstDateOfMonth, -1),
        ).date;
        let todayDate: number | null = null;
        const weekNumbers: number[] = [];
        const days: NgxCalendarCell[][] = [];

        // The day of the month of a cell: below 1 in the previous month, above the days of the month in the next one
        let day = 1 - firstRowOffset;
        for (let i = 0; i < WEEKS_PER_VIEW; i++) {
            const week: NgxCalendarCell[] = [];
            for (let j = 0; j < DAYS_PER_WEEK; j++, day++) {
                const date = addDays(firstDateOfMonth, day - 1);
                if (j === 0 && minimalDays !== null) {
                    // The row is the week of its first day, numbered by the rule of the locale
                    weekNumbers.push(
                        getWeekNumber(date.year, date.month, date.date, weekStart, minimalDays),
                    );
                }
                const dayOfMonth =
                    day < 1
                        ? daysInPreviousMonth + day
                        : day > daysInMonth
                          ? day - daysInMonth
                          : day;
                week.push(
                    this.createDateCell(
                        date,
                        day,
                        day < 1 || day > daysInMonth,
                        dateNames[dayOfMonth - 1],
                        (weekStart + j) % DAYS_PER_WEEK,
                    ),
                );
                if (isSameDay(now, date)) {
                    todayDate = day;
                }
            }
            days.push(week);
        }

        return { days, todayDate, weekNumbers, firstRowOffset, daysInMonth };
    });

    protected readonly days = computed(() => this.calendar().days);

    /** The date of the month that today falls on. */
    protected readonly todayDate = computed(() => this.calendar().todayDate);

    /** The numbers of the weeks of the rows, with showCalendarWeeks */
    private readonly weekNumbers = computed(() => this.calendar().weekNumbers);

    /** The numbers of the weeks in the digits of the locale */
    protected readonly weekNumberNames = computed(() => {
        const digits = this.digits();
        return this.weekNumbers().map(week => digits.format(week));
    });

    protected readonly activeCell = computed(
        () =>
            differenceInDays(this.pickerMoment(), this.firstDateOfMonth()) +
            this.calendar().firstRowOffset,
    );

    /** The days of the month of the selected dates: one in the single mode, 'from' and 'to' in the range modes */
    protected readonly selectedDates = computed<(number | null)[]>(() => {
        const firstDateOfMonth = this.firstDateOfMonth();
        const dayOf = (selected: NgxDateTimeFields | null): number | null =>
            selected === null ? null : differenceInDays(selected, firstDateOfMonth) + 1;

        if (this.selectMode() === 'single') {
            const day = dayOf(this.selected());
            return day === null ? [] : [day];
        }
        return this.selecteds().map(dayOf);
    });

    protected selectCalendarCell(cell: NgxCalendarCell): void {
        // A hidden day of another month is not selected
        if (cell.enabled && !this.disabled() && !(this.hideOtherMonths() && cell.out)) {
            this.selectDate(cell.value);
        }
    }

    private selectDate(date: number): void {
        this.selectedChange.emit(addDays(this.firstDateOfMonth(), date - 1));
    }

    protected handleCalendarKeydown(event: KeyboardEvent): void {
        if (this.disabled()) {
            return;
        }
        const moment = this.pickerMoment();
        // The step of the left arrow: back in time, forward from right to left
        const left = this.dir?.value === 'rtl' ? 1 : -1;
        let next: NgxDateTimeFields;
        switch (event.key) {
            case 'ArrowLeft':
                next = addDays(moment, left);
                break;
            case 'ArrowRight':
                next = addDays(moment, -left);
                break;
            case 'ArrowUp':
                next = addDays(moment, -7);
                break;
            case 'ArrowDown':
                next = addDays(moment, 7);
                break;
            case 'Home':
                next = withTimeOf(this.firstDateOfMonth(), moment);
                break;
            case 'End':
                next = withTimeOf(
                    addDays(this.firstDateOfMonth(), this.calendar().daysInMonth - 1),
                    moment,
                );
                break;
            // A month, with Alt a year
            case 'PageUp':
                next = this.dateTimeCalendar[event.altKey ? 'addYears' : 'addMonths'](moment, -1);
                break;
            case 'PageDown':
                next = this.dateTimeCalendar[event.altKey ? 'addYears' : 'addMonths'](moment, 1);
                break;
            case 'Enter':
            case ' ':
                // As a click on the active cell. The cell keeps the focus, or the calendar focuses its new view
                this.selectCalendarCell(this.days().flat()[this.activeCell()]);
                event.preventDefault();
                return;
            default:
                return;
        }

        this.pickerMomentChange.emit(next);
        this.focusActiveCell();
        event.preventDefault();
    }

    /**
     * @param day the day of the month of the date: below 1 or above the days of the month for another month
     * @param out whether the date is of another month
     * @param dateName the day of its month that the date is, in the digits of the locale
     * @param dayOfWeek the day of the week of the date: 0 is Sunday
     */
    private createDateCell(
        date: NgxDateTimeFields,
        day: number,
        out: boolean,
        dateName: string,
        dayOfWeek: number,
    ): NgxCalendarCell {
        return new NgxCalendarCell(
            day,
            dateName,
            this.dateTimeAdapter.format(
                date,
                this.dateTimeFormats.dateA11yLabel,
                this.dateTimeCalendar,
            ),
            isDateSelectable(date, this.dateFilter(), this.minDate(), this.maxDate()),
            out,
            'ngx-dt-day-' + dayOfWeek,
            this.disabledReason(date),
        );
    }

    /**
     * Why the day cannot be selected: it is before the min or after the max, which maxRange may give.
     * Null for a day that can be, and for one that the filter of the application rejects: its reason is not known.
     */
    private disabledReason(date: NgxDateTimeFields): string | null {
        const min = this.minDate();
        const max = this.maxDate();
        if (min !== null && compareFields(date, min) < 0) {
            return this.minDateHint();
        }
        if (max !== null && compareFields(date, max) > 0) {
            return this.maxDateHint();
        }
        return null;
    }

    /** The label with the bound as its {date}: the one of maxRange when the bound is the one it gives */
    private boundHint(
        bound: NgxDateTimeFields | null,
        rangeBound: NgxDateTimeFields | null,
        label: string,
        rangeLabel: string,
    ): string | null {
        if (bound === null) {
            return null;
        }
        const ofRange = rangeBound !== null && isSameFields(bound, rangeBound);
        // No-break spaces: the hint wraps between the words of the label, not inside the date
        const date = this.dateTimeAdapter
            .format(bound, this.dateTimeFormats.dateA11yLabel, this.dateTimeCalendar)
            .replace(/ /g, '\u00a0');
        return (ofRange ? rangeLabel : label).replace('{date}', date);
    }

    private focusActiveCell() {
        this.calendarBodyElm().focusActiveCell();
    }
}
