import { Directionality } from '@angular/cdk/bidi';
import {
    booleanAttribute,
    Component,
    computed,
    inject,
    input,
    linkedSignal,
    output,
    viewChild,
    ViewEncapsulation,
} from '@angular/core';
import { NgxDateTimeFields } from '../utils/date-fields';
import { LocaleDigits, localeDigits } from '../utils/locale-utils';
import { injectDateTimeAdapter } from './adapters/date-time-adapter';
import { NgxCalendarBody, NgxCalendarCell } from './calendar-body';
import { injectDateTimeCalendar } from './calendars/provide-calendar';
import {
    adapterLocale,
    currentFields,
    isDateSelectable,
    isMonthSelectable,
    momentInput,
    NgxSelectMode,
} from './date-time-base';
import { NgxDateTimeIntl } from './date-time-intl';
import { NGX_DATE_TIME_OPTIONS } from './options';

@Component({
    selector: 'ngx-date-time-multi-year-view',
    templateUrl: './multi-year-view.html',
    styleUrls: ['./calendar-view.scss', './controls.scss'],
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'ngx-dt-calendar-view ngx-dt-calendar-multi-year-view',
    },
    imports: [NgxCalendarBody],
})
export class NgxMultiYearView {
    private readonly pickerIntl = inject(NgxDateTimeIntl);

    /** The direction of the page: right to left, the left and right arrows swap */
    private readonly dir = inject(Directionality, { optional: true });
    private readonly dateTimeAdapter = injectDateTimeAdapter();
    private readonly locale = adapterLocale(this.dateTimeAdapter);
    private readonly dateTimeCalendar = injectDateTimeCalendar();

    /** The year of the date in the calendar */
    private readonly yearOf = (date: NgxDateTimeFields) =>
        this.dateTimeCalendar.toCalendarDate(date).year;

    /** The digits of the locale: the years are written in them */
    private readonly digits = computed(() => localeDigits(this.locale()));

    /** The grid of the view, from the multiYear option */
    protected readonly grid = inject(NGX_DATE_TIME_OPTIONS).multiYear;

    /** The number of years on a page of the view */
    private readonly pageSize = this.grid.yearsPerRow * this.grid.yearRows;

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

    /** The date the view shows the page of years of and the active cell for, the current one for no date */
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

    /** Whether the picker selects a month: a year is enabled when the first day of one of its months is selectable */
    readonly yearOnly = input(false, { transform: booleanAttribute });

    /** Whether the picker selects a year: a year cell is enabled when its first day is selectable */
    readonly multiYearOnly = input(false, { transform: booleanAttribute });

    /** Whether the view is disabled: it takes no clicks, keys or focus */
    readonly disabled = input(false, { transform: booleanAttribute });

    /** The id of the element that labels the grid: the calendar gives the one of its period text */
    readonly labelId = input<string | null>(null);

    /** Emits the picker moment in the selected year */
    readonly selectedChange = output<NgxDateTimeFields>();

    /** Emits the selected year. This doesn't imply a change on the selected date */
    readonly yearSelected = output<NgxDateTimeFields>();

    /** Emits the date the keyboard moved the active cell to */
    readonly pickerMomentChange = output<NgxDateTimeFields>();

    /** The body of calendar table */
    private readonly calendarBodyElm = viewChild.required(NgxCalendarBody);

    /**
     * The date the view shows: the picker moment, or the page the arrow buttons moved to.
     * A new picker moment resets it.
     */
    private readonly moment = linkedSignal(() => this.pickerMoment());

    /** The first year of the page the view shows */
    private readonly firstYear = computed(() => {
        const year = this.yearOf(this.moment());
        return year - this.mod(year, this.pageSize);
    });

    protected readonly years = computed(() => {
        const firstYear = this.firstYear();
        const digits = this.digits();
        const minDate = this.minDate();
        const maxDate = this.maxDate();
        const minYear = minDate === null ? null : this.yearOf(minDate);
        const maxYear = maxDate === null ? null : this.yearOf(maxDate);
        const years: NgxCalendarCell[][] = [];
        for (let i = 0; i < this.grid.yearRows; i++) {
            const row: NgxCalendarCell[] = [];
            for (let j = 0; j < this.grid.yearsPerRow; j++) {
                const year = firstYear + j + i * this.grid.yearsPerRow;
                row.push(this.createYearCell(year, digits, minYear, maxYear));
            }
            years.push(row);
        }
        return years;
    });

    protected readonly todayYear = computed(() => this.yearOf(currentFields(this.dateTimeAdapter)));

    protected readonly selectedYears = computed<(number | null)[]>(() => {
        if (this.selectMode() === 'single') {
            const selected = this.selected();
            return selected !== null ? [this.yearOf(selected)] : [];
        }
        return this.selecteds().map(selected => (selected !== null ? this.yearOf(selected) : null));
    });

    protected readonly activeCell = computed(() =>
        this.mod(this.yearOf(this.moment()), this.pageSize),
    );

    protected readonly tableHeader = computed(() => {
        const firstYear = this.firstYear();
        const digits = this.digits();
        return `${this.yearName(firstYear, digits)} - ${this.yearName(firstYear + this.pageSize - 1, digits)}`;
    });

    /** Whether the previous page button is enabled: the page is not the one of the min date */
    protected readonly previousEnabled = computed(() => {
        const minDate = this.minDate();
        return minDate === null || !this.isSameYearList(this.moment(), minDate);
    });

    /** Whether the next page button is enabled: the page is not the one of the max date */
    protected readonly nextEnabled = computed(() => {
        const maxDate = this.maxDate();
        return maxDate === null || !this.isSameYearList(this.moment(), maxDate);
    });

    protected readonly prevButtonLabel = computed(() =>
        this.pickerIntl.labels().prevMultiYearLabel.replace('{count}', String(this.pageSize)),
    );

    protected readonly nextButtonLabel = computed(() =>
        this.pickerIntl.labels().nextMultiYearLabel.replace('{count}', String(this.pageSize)),
    );

    protected selectCalendarCell(cell: NgxCalendarCell): void {
        if (cell.enabled && !this.disabled()) {
            this.selectYear(cell.value);
        }
    }

    private selectYear(year: number): void {
        const moment = this.moment();
        this.yearSelected.emit(this.dateTimeCalendar.startOfYear(year));
        // The month, the day and the time of the picker moment: the last day of a shorter month
        this.selectedChange.emit(
            this.dateTimeCalendar.addYears(moment, year - this.yearOf(moment)),
        );
    }

    /** Show the previous page of years */
    protected prevYearList(event: Event): void {
        this.moment.update(moment => this.dateTimeCalendar.addYears(moment, -this.pageSize));
        event.preventDefault();
    }

    /** Show the next page of years */
    protected nextYearList(event: Event): void {
        this.moment.update(moment => this.dateTimeCalendar.addYears(moment, this.pageSize));
        event.preventDefault();
    }

    protected handleCalendarKeydown(event: KeyboardEvent): void {
        if (this.disabled()) {
            return;
        }
        const moment = this.moment();
        const year = this.yearOf(moment);
        const addYears = (amount: number) => this.dateTimeCalendar.addYears(moment, amount);
        // The step of the left arrow: back in time, forward from right to left
        const left = this.dir?.value === 'rtl' ? 1 : -1;
        let next: NgxDateTimeFields;
        switch (event.key) {
            case 'ArrowLeft':
                next = addYears(left);
                break;
            case 'ArrowRight':
                next = addYears(-left);
                break;
            case 'ArrowUp':
                next = addYears(-this.grid.yearsPerRow);
                break;
            case 'ArrowDown':
                next = addYears(this.grid.yearsPerRow);
                break;
            case 'Home':
                next = addYears(-this.mod(year, this.pageSize));
                break;
            case 'End':
                next = addYears(this.pageSize - this.mod(year, this.pageSize) - 1);
                break;
            // A page of years, with Alt 10 pages
            case 'PageUp':
                next = addYears((event.altKey ? -10 : -1) * this.pageSize);
                break;
            case 'PageDown':
                next = addYears((event.altKey ? 10 : 1) * this.pageSize);
                break;
            case 'Enter':
            case ' ':
                // As a click on the active cell. The cell keeps the focus, or the calendar focuses its new view
                this.selectCalendarCell(this.years().flat()[this.activeCell()]);
                event.preventDefault();
                return;
            default:
                return;
        }

        this.pickerMomentChange.emit(next);
        this.focusActiveCell();
        event.preventDefault();
    }

    /** @param minYear the year of the min date in the calendar, maxYear the one of the max date */
    private createYearCell(
        year: number,
        digits: LocaleDigits,
        minYear: number | null,
        maxYear: number | null,
    ): NgxCalendarCell {
        const label = this.dateTimeAdapter.getYearName(year, this.dateTimeCalendar);
        return new NgxCalendarCell(
            year,
            this.yearName(year, digits, label),
            label,
            this.isYearEnabled(year, minYear, maxYear),
            false,
            'ngx-dt-year-' + year,
        );
    }

    private isYearEnabled(year: number, minYear: number | null, maxYear: number | null): boolean {
        if ((maxYear !== null && year > maxYear) || (minYear !== null && year < minYear)) {
            return false;
        }

        const minDate = this.minDate();
        const maxDate = this.maxDate();

        const dateFilter = this.dateFilter();

        // In multiYearOnly the picked year is its first day
        if (this.multiYearOnly()) {
            return isDateSelectable(
                this.dateTimeCalendar.startOfYear(year),
                dateFilter,
                minDate,
                maxDate,
            );
        }

        // Without a filter a year between the years of the min and the max dates has selectable days
        const yearOnly = this.yearOnly();
        if (!yearOnly && !dateFilter) {
            return true;
        }

        // In yearOnly the picked month is its first day
        for (let month = 0; month < this.dateTimeCalendar.getMonthsInYear(year); month++) {
            if (
                isMonthSelectable(
                    this.dateTimeCalendar,
                    year,
                    month,
                    yearOnly,
                    dateFilter,
                    minDate,
                    maxDate,
                )
            ) {
                return true;
            }
        }
        return false;
    }

    /**
     * The text of a year: its number in the digits of the locale, the name that the adapter gives it
     * in another calendar, 令和8年 in the Japanese one
     * @param adapterName the name that the adapter gives the year, when it is already known
     */
    private yearName(year: number, digits: LocaleDigits, adapterName?: string): string {
        return this.dateTimeCalendar.id === 'gregory'
            ? digits.format(year)
            : (adapterName ?? this.dateTimeAdapter.getYearName(year, this.dateTimeCalendar));
    }

    private isSameYearList(date1: NgxDateTimeFields, date2: NgxDateTimeFields): boolean {
        return (
            Math.floor(this.yearOf(date1) / this.pageSize) ===
            Math.floor(this.yearOf(date2) / this.pageSize)
        );
    }

    /** The remainder that is never negative */
    private mod(value: number, divisor: number): number {
        return ((value % divisor) + divisor) % divisor;
    }

    private focusActiveCell() {
        this.calendarBodyElm().focusActiveCell();
    }
}
