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
import { NgxDateTimeFields } from '../utils/date-fields';
import { injectDateTimeAdapter } from './adapters/date-time-adapter';
import { injectDateTimeFormats } from './adapters/date-time-format';
import { NgxCalendarBody, NgxCalendarCell } from './calendar-body';
import { injectDateTimeCalendar } from './calendars/provide-calendar';
import {
    adapterLocale,
    currentFields,
    isMonthSelectable,
    momentInput,
    NgxSelectMode,
} from './date-time-base';

const MONTHS_PER_ROW = 3;

@Component({
    selector: 'ngx-date-time-year-view',
    exportAs: 'ngxYearView',
    templateUrl: './year-view.html',
    styleUrl: './calendar-view.scss',
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'ngx-dt-calendar-view',
    },
    imports: [NgxCalendarBody],
})
export class NgxYearView {
    /** The direction of the page: right to left, the left and right arrows swap */
    private readonly dir = inject(Directionality, { optional: true });
    private readonly dateTimeAdapter = injectDateTimeAdapter();
    private readonly dateTimeFormats = injectDateTimeFormats();
    private readonly locale = adapterLocale(this.dateTimeAdapter);
    private readonly dateTimeCalendar = injectDateTimeCalendar();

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

    /** The date the view shows the year of and the active cell for, the current one for no date */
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

    /** Whether the picker selects a month: a month cell is enabled when its first day is selectable */
    readonly yearOnly = input(false, { transform: booleanAttribute });

    /** Whether the view is disabled: it takes no clicks, keys or focus */
    readonly disabled = input(false, { transform: booleanAttribute });

    /** The id of the element that labels the grid: the calendar gives the one of its period text */
    readonly labelId = input<string | null>(null);

    /** Emits the picker moment in the selected month */
    readonly selectedChange = output<NgxDateTimeFields>();

    /** Emits the selected month. This doesn't imply a change on the selected date */
    readonly monthSelected = output<NgxDateTimeFields>();

    /** Emits the date the keyboard moved the active cell to */
    readonly pickerMomentChange = output<NgxDateTimeFields>();

    /** The body of calendar table */
    private readonly calendarBodyElm = viewChild.required(NgxCalendarBody);

    /** The day of the calendar of the picker moment */
    private readonly calendarDate = computed(() =>
        this.dateTimeCalendar.toCalendarDate(this.pickerMoment()),
    );

    /** The year the view shows */
    private readonly year = computed(() => this.calendarDate().year);

    private readonly monthsInYear = computed(() =>
        this.dateTimeCalendar.getMonthsInYear(this.year()),
    );

    protected readonly months = computed(() => {
        // The names and the labels of the cells follow the locale
        this.locale();
        const year = this.year();
        const monthNames = this.dateTimeAdapter.getMonthNames('short', year, this.dateTimeCalendar);

        // The last row of a year of 13 months has one month
        const months: NgxCalendarCell[][] = [];
        for (let first = 0; first < this.monthsInYear(); first += MONTHS_PER_ROW) {
            const row: NgxCalendarCell[] = [];
            for (
                let month = first;
                month < Math.min(first + MONTHS_PER_ROW, this.monthsInYear());
                month++
            ) {
                row.push(this.createMonthCell(year, month, monthNames[month] ?? String(month + 1)));
            }
            months.push(row);
        }
        return months;
    });

    protected readonly activeCell = computed(() => this.calendarDate().month);

    protected readonly todayMonth = computed(() =>
        this.getMonthInCurrentYear(currentFields(this.dateTimeAdapter), this.year()),
    );

    /** The months of the selected dates: one in the single mode, 'from' and 'to' in the range modes */
    protected readonly selectedMonths = computed<(number | null)[]>(() => {
        const year = this.year();
        if (this.selectMode() === 'single') {
            const selected = this.selected();
            return selected !== null ? [this.getMonthInCurrentYear(selected, year)] : [];
        }
        const [from = null, to = null] = this.selecteds();
        return [this.getMonthInCurrentYear(from, year), this.getMonthInCurrentYear(to, year)];
    });

    protected selectCalendarCell(cell: NgxCalendarCell): void {
        if (cell.enabled && !this.disabled()) {
            this.selectMonth(cell.value);
        }
    }

    private selectMonth(month: number): void {
        this.monthSelected.emit(
            this.dateTimeCalendar.fromCalendarDate({ year: this.year(), month, date: 1 }),
        );
        // The day and the time of the picker moment, the last day of a shorter month
        this.selectedChange.emit(
            this.dateTimeCalendar.addMonths(this.pickerMoment(), month - this.calendarDate().month),
        );
    }

    protected handleCalendarKeydown(event: KeyboardEvent): void {
        if (this.disabled()) {
            return;
        }
        const moment = this.pickerMoment();
        const { month } = this.calendarDate();
        const addMonths = (amount: number) => this.dateTimeCalendar.addMonths(moment, amount);
        // The step of the left arrow: back in time, forward from right to left
        const left = this.dir?.value === 'rtl' ? 1 : -1;
        let next: NgxDateTimeFields;
        switch (event.key) {
            case 'ArrowLeft':
                next = addMonths(left);
                break;
            case 'ArrowRight':
                next = addMonths(-left);
                break;
            case 'ArrowUp':
                next = addMonths(-MONTHS_PER_ROW);
                break;
            case 'ArrowDown':
                next = addMonths(MONTHS_PER_ROW);
                break;
            case 'Home':
                next = addMonths(-month);
                break;
            case 'End':
                next = addMonths(this.monthsInYear() - 1 - month);
                break;
            // A year, with Alt 10 years
            case 'PageUp':
                next = this.dateTimeCalendar.addYears(moment, event.altKey ? -10 : -1);
                break;
            case 'PageDown':
                next = this.dateTimeCalendar.addYears(moment, event.altKey ? 10 : 1);
                break;
            case 'Enter':
            case ' ':
                // As a click on the active cell. The cell keeps the focus, or the calendar focuses its new view
                this.selectCalendarCell(this.months().flat()[this.activeCell()]);
                event.preventDefault();
                return;
            default:
                return;
        }

        this.pickerMomentChange.emit(next);
        this.focusActiveCell();
        event.preventDefault();
    }

    private createMonthCell(year: number, month: number, monthName: string): NgxCalendarCell {
        return new NgxCalendarCell(
            month,
            monthName,
            this.dateTimeAdapter.format(
                this.dateTimeCalendar.fromCalendarDate({ year, month, date: 1 }),
                this.dateTimeFormats.monthYearA11yLabel,
                this.dateTimeCalendar,
            ),
            this.isMonthEnabled(year, month),
            false,
            'ngx-dt-month-' + month,
        );
    }

    private isMonthEnabled(year: number, month: number): boolean {
        // In yearOnly the picked month is its first day
        return isMonthSelectable(
            this.dateTimeCalendar,
            year,
            month,
            this.yearOnly(),
            this.dateFilter(),
            this.minDate(),
            this.maxDate(),
        );
    }

    /**
     * The month of the date in the given year: -1 for a year before it, the number of its months for a year after it,
     * null for no date
     */
    private getMonthInCurrentYear(date: NgxDateTimeFields | null, year: number): number | null {
        if (date === null) {
            return null;
        }
        const day = this.dateTimeCalendar.toCalendarDate(date);
        if (day.year < year) {
            return -1;
        }
        return day.year > year ? this.monthsInYear() : day.month;
    }

    private focusActiveCell() {
        this.calendarBodyElm().focusActiveCell();
    }
}
