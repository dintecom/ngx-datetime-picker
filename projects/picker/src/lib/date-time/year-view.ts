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
    NgxCalendarCell,
    NgxCalendarBody
} from './calendar-body';
import { Directionality } from '@angular/cdk/bidi';
import { injectDateTimeAdapter } from './adapters/date-time-adapter';
import { injectDateTimeFormats } from './adapters/date-time-format';
import { adapterLocale, currentFields, isMonthSelectable, momentInput, NgxSelectMode } from './date-time-base';
import { addMonths, addYears, createFields, NgxDateTimeFields } from '../utils/date-fields';

const MONTHS_PER_YEAR = 12;
const MONTHS_PER_ROW = 3;

@Component({
    selector: 'ngx-date-time-year-view',
    exportAs: 'ngxYearView',
    templateUrl: './year-view.html',
    host: {
        class: 'ngx-dt-calendar-view'
    },
    imports: [NgxCalendarBody]
})
export class NgxYearView {
    /** The direction of the page: right to left, the left and right arrows swap */
    private readonly dir = inject(Directionality, { optional: true });
    private readonly dateTimeAdapter = injectDateTimeAdapter();
    private readonly dateTimeFormats = injectDateTimeFormats();
    private readonly locale = adapterLocale(this.dateTimeAdapter);

    /** The select mode of the picker */
    readonly selectMode = input<NgxSelectMode>('single');

    /** The currently selected date. */
    readonly selected = input<NgxDateTimeFields | null>(null);

    /** The selected dates in the range modes */
    readonly selecteds = input<(NgxDateTimeFields | null)[], (NgxDateTimeFields | null)[] | null | undefined>([], {
        transform: values => values ?? []
    });

    /** The date the view shows the year of and the active cell for, the current one for no date */
    readonly pickerMoment = input<NgxDateTimeFields, NgxDateTimeFields | null | undefined>(
        currentFields(this.dateTimeAdapter),
        { transform: momentInput(this.dateTimeAdapter) }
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

    /** The year the view shows */
    private readonly year = computed(() => this.pickerMoment().year);

    protected readonly months = computed(() => {
        // The names and the labels of the cells follow the locale
        this.locale();
        const year = this.year();
        const monthNames = this.dateTimeAdapter.getMonthNames('short');

        const months: NgxCalendarCell[][] = [];
        for (let i = 0; i < MONTHS_PER_YEAR / MONTHS_PER_ROW; i++) {
            const row: NgxCalendarCell[] = [];
            for (let j = 0; j < MONTHS_PER_ROW; j++) {
                const month = j + i * MONTHS_PER_ROW;
                row.push(this.createMonthCell(year, month, monthNames[month]));
            }
            months.push(row);
        }
        return months;
    });

    protected readonly activeCell = computed(() => this.pickerMoment().month);

    protected readonly todayMonth = computed(() =>
        this.getMonthInCurrentYear(currentFields(this.dateTimeAdapter), this.year())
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
        const moment = this.pickerMoment();
        this.monthSelected.emit(createFields(moment.year, month, 1));
        // The day and the time of the picker moment, the last day of a shorter month
        this.selectedChange.emit(addMonths(moment, month - moment.month));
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
                next = addMonths(moment, left);
                break;
            case 'ArrowRight':
                next = addMonths(moment, -left);
                break;
            case 'ArrowUp':
                next = addMonths(moment, -3);
                break;
            case 'ArrowDown':
                next = addMonths(moment, 3);
                break;
            case 'Home':
                next = addMonths(moment, -moment.month);
                break;
            case 'End':
                next = addMonths(moment, 11 - moment.month);
                break;
            // A year, with Alt 10 years
            case 'PageUp':
                next = addYears(moment, event.altKey ? -10 : -1);
                break;
            case 'PageDown':
                next = addYears(moment, event.altKey ? 10 : 1);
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
            this.dateTimeAdapter.format(createFields(year, month, 1), this.dateTimeFormats.monthYearA11yLabel),
            this.isMonthEnabled(year, month),
            false,
            'ngx-dt-month-' + month
        );
    }

    private isMonthEnabled(year: number, month: number): boolean {
        // In yearOnly the picked month is its first day
        return isMonthSelectable(year, month, this.yearOnly(), this.dateFilter(), this.minDate(), this.maxDate());
    }

    /** The month of the date in the given year: -1 for a year before it, 12 for a year after it, null for no date */
    private getMonthInCurrentYear(date: NgxDateTimeFields | null, year: number): number | null {
        if (date === null) {
            return null;
        }
        if (date.year < year) {
            return -1;
        }
        return date.year > year ? 12 : date.month;
    }

    private focusActiveCell() {
        this.calendarBodyElm().focusActiveCell();
    }
}
