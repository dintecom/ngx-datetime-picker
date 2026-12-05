import {
    booleanAttribute,
    Component,
    computed,
    inject,
    input,
    linkedSignal,
    output,
    viewChild
} from '@angular/core';
import { injectDateTimeAdapter } from './adapter/date-time-adapter';
import { CalendarCell, OwlCalendarBody } from './calendar-body';
import { dateInput, SelectMode } from './date-time-base';
import { OwlDateTimeIntl } from './date-time-intl';
import { OWL_DATE_TIME_OPTIONS } from './options';

@Component({
    selector: 'owl-date-time-multi-year-view',
    templateUrl: './multi-year-view.html',
    host: {
        class: 'owl-dt-calendar-view owl-dt-calendar-multi-year-view'
    },
    imports: [OwlCalendarBody]
})
export class OwlMultiYearView<T> {
    private readonly pickerIntl = inject(OwlDateTimeIntl);

    private readonly dateTimeAdapter = injectDateTimeAdapter<T>();
    private readonly toDate = dateInput(this.dateTimeAdapter);

    /** The grid of the view, from the multiYear option */
    readonly grid = inject(OWL_DATE_TIME_OPTIONS).multiYear;

    /** The number of years on a page of the view */
    private readonly pageSize = this.grid.yearsPerRow * this.grid.yearRows;

    /** The select mode of the picker */
    readonly selectMode = input<SelectMode>('single');

    /** The currently selected date. */
    readonly selected = input<T | null, unknown>(null, { transform: this.toDate });

    /** The selected dates in the range modes */
    readonly selecteds = input<(T | null)[], unknown[] | null | undefined>([], {
        transform: values => (values ?? []).map(value => this.toDate(value))
    });

    /** The date the view shows the page of years of and the active cell for */
    readonly pickerMoment = input<T, unknown>(this.dateTimeAdapter.now(), {
        transform: value => this.toDate(value) ?? this.dateTimeAdapter.now()
    });

    /** A function used to filter which dates are selectable */
    readonly dateFilter = input<((date: T) => boolean) | null | undefined>(null);

    /** The minimum selectable date. */
    readonly minDate = input<T | null, unknown>(null, { transform: this.toDate });

    /** The maximum selectable date. */
    readonly maxDate = input<T | null, unknown>(null, { transform: this.toDate });

    /** Whether the picker selects a month: a year is enabled when the first day of one of its months is selectable */
    readonly yearOnly = input(false, { transform: booleanAttribute });

    /** Whether the picker selects a year: a year cell is enabled when its January 1 is selectable */
    readonly multiyearOnly = input(false, { transform: booleanAttribute });

    /** Emits the picker moment in the selected year */
    readonly selectedChange = output<T>();

    /** Emits the selected year. This doesn't imply a change on the selected date */
    readonly yearSelected = output<T>();

    /** Emits when any date is activated. */
    readonly pickerMomentChange = output<T>();

    /** Emits when use keyboard enter to select a calendar cell */
    readonly keyboardEnter = output<void>();

    /** The body of calendar table */
    readonly calendarBodyElm = viewChild.required(OwlCalendarBody);

    /**
     * The date the view shows: the picker moment, or the page the arrow buttons moved to.
     * A new picker moment resets it.
     */
    private readonly moment = linkedSignal(() => this.pickerMoment());

    /** The first year of the page the view shows */
    private readonly firstYear = computed(() => {
        const year = this.dateTimeAdapter.getYear(this.moment());
        return year - this.mod(year, this.pageSize);
    });

    readonly years = computed(() => {
        const firstYear = this.firstYear();
        const years: CalendarCell[][] = [];
        for (let i = 0; i < this.grid.yearRows; i++) {
            const row: CalendarCell[] = [];
            for (let j = 0; j < this.grid.yearsPerRow; j++) {
                row.push(this.createYearCell(firstYear + j + i * this.grid.yearsPerRow));
            }
            years.push(row);
        }
        return years;
    });

    readonly todayYear = this.dateTimeAdapter.getYear(this.dateTimeAdapter.now());

    readonly selectedYears = computed<(number | null)[]>(() => {
        if (this.selectMode() === 'single') {
            const selected = this.selected();
            return selected ? [this.dateTimeAdapter.getYear(selected)] : [];
        }
        return this.selecteds().map(selected =>
            selected && this.dateTimeAdapter.isValid(selected)
                ? this.dateTimeAdapter.getYear(selected)
                : null
        );
    });

    readonly activeCell = computed(() =>
        this.mod(this.dateTimeAdapter.getYear(this.moment()), this.pageSize)
    );

    readonly tableHeader = computed(() => {
        const firstYear = this.firstYear();
        return `${firstYear} - ${firstYear + this.pageSize - 1}`;
    });

    /** Whether the previous page button is enabled: the page is not the one of the min date */
    protected readonly previousEnabled = computed(() => {
        const minDate = this.minDate();
        return !minDate || !this.isSameYearList(this.moment(), minDate);
    });

    /** Whether the next page button is enabled: the page is not the one of the max date */
    protected readonly nextEnabled = computed(() => {
        const maxDate = this.maxDate();
        return !maxDate || !this.isSameYearList(this.moment(), maxDate);
    });

    readonly prevButtonLabel = computed(() =>
        this.pickerIntl.labels().prevMultiYearLabel.replace('{count}', String(this.pageSize))
    );

    readonly nextButtonLabel = computed(() =>
        this.pickerIntl.labels().nextMultiYearLabel.replace('{count}', String(this.pageSize))
    );

    selectCalendarCell(cell: CalendarCell): void {
        if (cell.enabled) {
            this.selectYear(cell.value);
        }
    }

    private selectYear(year: number): void {
        const moment = this.moment();
        this.yearSelected.emit(this.dateTimeAdapter.createDate(year, 0, 1));
        const month = this.dateTimeAdapter.getMonth(moment);
        const daysInMonth = this.dateTimeAdapter.getNumDaysInMonth(
            this.dateTimeAdapter.createDate(year, month, 1)
        );
        const selected = this.dateTimeAdapter.createDate(
            year,
            month,
            Math.min(daysInMonth, this.dateTimeAdapter.getDate(moment)),
            this.dateTimeAdapter.getHours(moment),
            this.dateTimeAdapter.getMinutes(moment),
            this.dateTimeAdapter.getSeconds(moment),
        );

        this.selectedChange.emit(selected);
    }

    /** Show the previous page of years */
    prevYearList(event: Event): void {
        this.moment.update(moment => this.dateTimeAdapter.addCalendarYears(moment, -this.pageSize));
        event.preventDefault();
    }

    /** Show the next page of years */
    nextYearList(event: Event): void {
        this.moment.update(moment => this.dateTimeAdapter.addCalendarYears(moment, this.pageSize));
        event.preventDefault();
    }

    handleCalendarKeydown(event: KeyboardEvent): void {
        const adapter = this.dateTimeAdapter;
        const moment = this.moment();
        const year = adapter.getYear(moment);
        let next: T | undefined;
        switch (event.key) {
            // minus 1 year
            case 'ArrowLeft':
                next = adapter.addCalendarYears(moment, -1);
                break;

            // add 1 year
            case 'ArrowRight':
                next = adapter.addCalendarYears(moment, 1);
                break;

            // minus a row of years
            case 'ArrowUp':
                next = adapter.addCalendarYears(moment, -this.grid.yearsPerRow);
                break;

            // add a row of years
            case 'ArrowDown':
                next = adapter.addCalendarYears(moment, this.grid.yearsPerRow);
                break;

            // go to the first year of the year page
            case 'Home':
                next = adapter.addCalendarYears(moment, -this.mod(year, this.pageSize));
                break;

            // go to the last year of the year page
            case 'End':
                next = adapter.addCalendarYears(moment, this.pageSize - this.mod(year, this.pageSize) - 1);
                break;

            // minus 1 year page (or 10 year pages)
            case 'PageUp':
                next = adapter.addCalendarYears(moment, (event.altKey ? -10 : -1) * this.pageSize);
                break;

            // add 1 year page (or 10 year pages)
            case 'PageDown':
                next = adapter.addCalendarYears(moment, (event.altKey ? 10 : 1) * this.pageSize);
                break;

            case 'Enter':
                if (this.isYearEnabled(year)) {
                    this.selectYear(year);
                    this.keyboardEnter.emit();
                }
                break;

            default:
                return;
        }

        if (next) {
            this.pickerMomentChange.emit(next);
        }
        this.focusActiveCell();
        event.preventDefault();
    }

    private createYearCell(year: number): CalendarCell {
        const startDateOfYear = this.dateTimeAdapter.createDate(year, 0, 1);
        const ariaLabel = this.dateTimeAdapter.getYearName(startDateOfYear);
        const cellClass = 'owl-dt-year-' + year;
        return new CalendarCell(year, year.toString(), ariaLabel, this.isYearEnabled(year), false, cellClass);
    }

    private isYearEnabled(year: number): boolean {
        const adapter = this.dateTimeAdapter;
        const minDate = this.minDate();
        const maxDate = this.maxDate();

        if ((maxDate && year > adapter.getYear(maxDate)) || (minDate && year < adapter.getYear(minDate))) {
            return false;
        }

        const firstDate = adapter.createDate(year, 0, 1);

        // In multiyearOnly the picked year is its January 1
        if (this.multiyearOnly()) {
            return this.isDateEnabled(firstDate);
        }

        // In yearOnly the picked month is its first day
        if (this.yearOnly()) {
            for (let month = 0; month < 12; month++) {
                if (this.isDateEnabled(adapter.createDate(year, month, 1))) {
                    return true;
                }
            }
            return false;
        }

        // Without a filter a year between the years of the min and the max dates has selectable days
        if (!this.dateFilter()) {
            return true;
        }

        for (let date = firstDate; adapter.getYear(date) === year; date = adapter.addCalendarDays(date, 1)) {
            if (this.isDateEnabled(date)) {
                return true;
            }
        }
        return false;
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

    private isSameYearList(date1: T, date2: T): boolean {
        return Math.floor(this.dateTimeAdapter.getYear(date1) / this.pageSize) ===
            Math.floor(this.dateTimeAdapter.getYear(date2) / this.pageSize);
    }

    /** The remainder that is never negative */
    private mod(value: number, divisor: number): number {
        return ((value % divisor) + divisor) % divisor;
    }

    private focusActiveCell() {
        this.calendarBodyElm().focusActiveCell();
    }
}
