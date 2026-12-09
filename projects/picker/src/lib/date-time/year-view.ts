import {
    booleanAttribute,
    Component,
    computed,
    DestroyRef,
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
import { adapterLocale, dateInput, isDateSelectable, SelectMode } from './date-time-base';

const MONTHS_PER_YEAR = 12;
const MONTHS_PER_ROW = 3;

@Component({
    selector: 'owl-date-time-year-view',
    exportAs: 'owlYearView',
    templateUrl: './year-view.html',
    host: {
        class: 'owl-dt-calendar-view'
    },
    imports: [OwlCalendarBody]
})
export class OwlYearView<T> {
    private readonly dateTimeAdapter = injectDateTimeAdapter<T>();
    private readonly toDate = dateInput(this.dateTimeAdapter);
    private readonly dateTimeFormats = injectDateTimeFormats();
    private readonly locale = adapterLocale(this.dateTimeAdapter);
    private readonly destroyRef = inject(DestroyRef);

    /** The select mode of the picker */
    readonly selectMode = input<SelectMode>('single');

    /** The currently selected date. */
    readonly selected = input<T | null, unknown>(null, { transform: this.toDate });

    /** The selected dates in the range modes */
    readonly selecteds = input<(T | null)[], unknown[] | null | undefined>([], {
        transform: values => (values ?? []).map(value => this.toDate(value))
    });

    /** The date the view shows the year of and the active cell for */
    readonly pickerMoment = input<T, unknown>(this.dateTimeAdapter.now(), {
        transform: value => this.toDate(value) ?? this.dateTimeAdapter.now()
    });

    /** A function used to filter which dates are selectable */
    readonly dateFilter = input<((date: T) => boolean) | null | undefined>(null);

    /** The minimum selectable date. */
    readonly minDate = input<T | null, unknown>(null, { transform: this.toDate });

    /** The maximum selectable date. */
    readonly maxDate = input<T | null, unknown>(null, { transform: this.toDate });

    /** Whether the picker selects a month: a month cell is enabled when its first day is selectable */
    readonly yearOnly = input(false, { transform: booleanAttribute });

    /** Whether the view is disabled: it takes no clicks, keys or focus */
    readonly disabled = input(false, { transform: booleanAttribute });

    /** Emits the picker moment in the selected month */
    readonly selectedChange = output<T>();

    /** Emits the selected month. This doesn't imply a change on the selected date */
    readonly monthSelected = output<T>();

    /** Emits the date the keyboard moved the active cell to */
    readonly pickerMomentChange = output<T>();

    /** The body of calendar table */
    readonly calendarBodyElm = viewChild.required(OwlCalendarBody);

    /** The year the view shows */
    private readonly year = computed(() => this.dateTimeAdapter.getYear(this.pickerMoment()));

    readonly months = computed(() => {
        // The names and the labels of the cells follow the locale
        this.locale();
        const year = this.year();
        const monthNames = this.dateTimeAdapter.getMonthNames('short');

        const months: CalendarCell[][] = [];
        for (let i = 0; i < MONTHS_PER_YEAR / MONTHS_PER_ROW; i++) {
            const row: CalendarCell[] = [];
            for (let j = 0; j < MONTHS_PER_ROW; j++) {
                const month = j + i * MONTHS_PER_ROW;
                row.push(this.createMonthCell(year, month, monthNames[month]));
            }
            months.push(row);
        }
        return months;
    });

    readonly activeCell = computed(() => this.dateTimeAdapter.getMonth(this.pickerMoment()));

    readonly todayMonth = computed(() => this.getMonthInCurrentYear(this.dateTimeAdapter.now(), this.year()));

    /** The months of the selected dates: one in the single mode, 'from' and 'to' in the range modes */
    readonly selectedMonths = computed<(number | null)[]>(() => {
        const year = this.year();
        if (this.selectMode() === 'single') {
            const selected = this.selected();
            return selected !== null ? [this.getMonthInCurrentYear(selected, year)] : [];
        }
        const [from = null, to = null] = this.selecteds();
        return [this.getMonthInCurrentYear(from, year), this.getMonthInCurrentYear(to, year)];
    });

    selectCalendarCell(cell: CalendarCell): void {
        if (cell.enabled && !this.disabled()) {
            this.selectMonth(cell.value);
        }
    }

    private selectMonth(month: number): void {
        const moment = this.pickerMoment();
        const year = this.dateTimeAdapter.getYear(moment);
        const firstDateOfMonth = this.dateTimeAdapter.createDate(year, month, 1);

        this.monthSelected.emit(firstDateOfMonth);

        const daysInMonth = this.dateTimeAdapter.getNumDaysInMonth(firstDateOfMonth);
        const result = this.dateTimeAdapter.createDate(
            year,
            month,
            Math.min(daysInMonth, this.dateTimeAdapter.getDate(moment)),
            this.dateTimeAdapter.getHours(moment),
            this.dateTimeAdapter.getMinutes(moment),
            this.dateTimeAdapter.getSeconds(moment)
        );

        this.selectedChange.emit(result);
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
                next = adapter.addCalendarMonths(moment, -1);
                break;
            case 'ArrowRight':
                next = adapter.addCalendarMonths(moment, 1);
                break;
            case 'ArrowUp':
                next = adapter.addCalendarMonths(moment, -3);
                break;
            case 'ArrowDown':
                next = adapter.addCalendarMonths(moment, 3);
                break;
            case 'Home':
                next = adapter.addCalendarMonths(moment, -adapter.getMonth(moment));
                break;
            case 'End':
                next = adapter.addCalendarMonths(moment, 11 - adapter.getMonth(moment));
                break;
            // A year, with Alt 10 years
            case 'PageUp':
                next = adapter.addCalendarYears(moment, event.altKey ? -10 : -1);
                break;
            case 'PageDown':
                next = adapter.addCalendarYears(moment, event.altKey ? 10 : 1);
                break;
            case 'Enter':
                if (this.isMonthEnabled(adapter.getYear(moment), adapter.getMonth(moment))) {
                    this.selectMonth(adapter.getMonth(moment));
                    // With yearOnly the month is the selection: the popup may have closed and destroyed the view
                    if (this.destroyRef.destroyed) {
                        return;
                    }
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

    private createMonthCell(year: number, month: number, monthName: string): CalendarCell {
        return new CalendarCell(
            month,
            monthName,
            this.dateTimeAdapter.format(
                this.dateTimeAdapter.createDate(year, month, 1),
                this.dateTimeFormats.monthYearA11yLabel
            ),
            this.isMonthEnabled(year, month),
            false,
            'owl-dt-month-' + month
        );
    }

    private isMonthEnabled(year: number, month: number): boolean {
        const adapter = this.dateTimeAdapter;
        const firstDate = adapter.createDate(year, month, 1);

        // In yearOnly the picked month is its first day
        if (this.yearOnly()) {
            return this.isDateEnabled(firstDate);
        }

        for (let date = firstDate; adapter.getMonth(date) === month; date = adapter.addCalendarDays(date, 1)) {
            if (this.isDateEnabled(date)) {
                return true;
            }
        }
        return false;
    }

    private isDateEnabled(date: T): boolean {
        return isDateSelectable(this.dateTimeAdapter, date, this.dateFilter(), this.minDate(), this.maxDate());
    }

    /** The month of the date in the given year: -1 for a year before it, 12 for a year after it, null for no date */
    private getMonthInCurrentYear(date: T | null, year: number): number | null {
        if (date === null) {
            return null;
        }

        const dateYear = this.dateTimeAdapter.getYear(date);
        if (dateYear < year) {
            return -1;
        }
        return dateYear > year ? 12 : this.dateTimeAdapter.getMonth(date);
    }

    private focusActiveCell() {
        this.calendarBodyElm().focusActiveCell();
    }
}
