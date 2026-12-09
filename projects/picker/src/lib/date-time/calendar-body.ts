import { afterNextRender, booleanAttribute, Component, ElementRef, inject, Injector, input, output } from '@angular/core';
import { SelectMode } from './date-time-base';

/** A cell of a calendar view: a day, a month or a year */
export class CalendarCell {
    constructor(
        public value: number,
        public displayValue: string,
        public ariaLabel: string,
        public enabled: boolean,
        public out = false,
        public cellClass = ''
    ) {}
}

@Component({
    selector: '[owl-date-time-calendar-body]',
    exportAs: 'owlDateTimeCalendarBody',
    templateUrl: './calendar-body.html',
    host: {
        class: 'owl-dt-calendar-body'
    }
})
export class OwlCalendarBody {
    private readonly elmRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);

    /** The cell number of the active cell in the table. */
    readonly activeCell = input(0);

    /** The cells to display in the table. */
    readonly rows = input<CalendarCell[][]>([]);

    /** The number of columns in the table. */
    readonly numCols = input(7);

    /** The ratio (width / height) to use for the cells in the table. */
    readonly cellRatio = input(1);

    /** The value in the table that corresponds to today. */
    readonly todayValue = input<number | null>(null);

    /** The values in the table that are selected: one in the single mode, 'from' and 'to' in the range modes. */
    readonly selectedValues = input<(number | null)[]>([]);

    /** The select mode of the picker */
    readonly selectMode = input<SelectMode>('single');

    /** Whether the cells are disabled: they take no clicks or focus */
    readonly disabled = input(false, { transform: booleanAttribute });

    /** Emits when a calendar cell is selected */
    readonly selectedValueChange = output<CalendarCell>();

    selectCell(cell: CalendarCell): void {
        if (!this.disabled()) {
            this.selectedValueChange.emit(cell);
        }
    }

    isActiveCell(rowIndex: number, colIndex: number): boolean {
        return rowIndex * this.numCols() + colIndex === this.activeCell();
    }

    isSelected(value: number): boolean {
        const [from, to] = this.selectedValues();
        return value === from || (this.isInRangeMode && value === to);
    }

    /** Whether the cell is in the selected range, its ends included */
    isInRange(value: number): boolean {
        if (!this.isInRangeMode) {
            return false;
        }
        const [from, to] = this.selectedValues();
        return this.hasValue(from) && this.hasValue(to)
            ? value >= from && value <= to
            : value === from || value === to;
    }

    isRangeFrom(value: number): boolean {
        return this.isInRangeMode && value === this.selectedValues()[0];
    }

    isRangeTo(value: number): boolean {
        return this.isInRangeMode && value === this.selectedValues()[1];
    }

    /** Moves the focus to the active cell after the next render: the cell may not be there yet */
    focusActiveCell(): void {
        afterNextRender(
            () => this.elmRef.nativeElement.querySelector<HTMLElement>('.owl-dt-calendar-cell-active')?.focus(),
            { injector: this.injector }
        );
    }

    private get isInRangeMode(): boolean {
        return this.selectMode() !== 'single';
    }

    private hasValue(value: number | null | undefined): value is number {
        return value !== null && value !== undefined;
    }
}
