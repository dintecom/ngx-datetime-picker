import { Directionality } from '@angular/cdk/bidi';
import {
    ConnectedPosition,
    FlexibleConnectedPositionStrategy,
    Overlay,
    OverlayRef,
} from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import {
    afterNextRender,
    booleanAttribute,
    Component,
    computed,
    DestroyRef,
    effect,
    ElementRef,
    inject,
    Injector,
    input,
    linkedSignal,
    output,
    TemplateRef,
    untracked,
    viewChild,
    ViewContainerRef,
    ViewEncapsulation,
} from '@angular/core';
import { NgxSelectMode } from './date-time-base';

/**
 * Moves the focus to the active cell inside the host after the next render: the cell may not be there yet.
 * @docs-private
 */
export function focusActiveCell(host: HTMLElement, injector: Injector): void {
    afterNextRender(
        () => host.querySelector<HTMLElement>('.ngx-dt-calendar-cell-active')?.focus(),
        { injector },
    );
}

/** A cell of a calendar view: a day, a month or a year */
export class NgxCalendarCell {
    /** @param disabledReason the hint of a cell that cannot be selected, null when the reason is not known */
    constructor(
        public value: number,
        public displayValue: string,
        public ariaLabel: string,
        public enabled: boolean,
        public out = false,
        public cellClass = '',
        public disabledReason: string | null = null,
    ) {}
}

let nextTooltipId = 0;

/** The hint over the middle of its cell, under it when there is no room above */
const TOOLTIP_POSITIONS: ConnectedPosition[] = [
    { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -4 },
    { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 4 },
];

@Component({
    selector: '[ngx-date-time-calendar-body]',
    exportAs: 'ngxDateTimeCalendarBody',
    templateUrl: './calendar-body.html',
    styleUrl: './calendar-body.scss',
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'ngx-dt-calendar-body',
    },
})
export class NgxCalendarBody {
    private readonly elmRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly overlay = inject(Overlay);
    private readonly viewContainerRef = inject(ViewContainerRef);
    private readonly dir = inject(Directionality, { optional: true });

    private readonly tooltipTemplate = viewChild.required<TemplateRef<unknown>>('tooltipTemplate');
    private tooltipRef: OverlayRef | null = null;
    private tooltipPosition: FlexibleConnectedPositionStrategy | null = null;
    private tooltipPortal: TemplatePortal | null = null;

    /** The element of the pointed cell: the origin of the hint */
    private pointedElement: HTMLElement | null = null;

    /** The cell number of the active cell in the table. */
    readonly activeCell = input(0);

    /** The cells to display in the table. */
    readonly rows = input<NgxCalendarCell[][]>([]);

    /** The number of columns in the table. */
    readonly numCols = input(7);

    /** The ratio (width / height) to use for the cells in the table. */
    readonly cellRatio = input(1);

    /** The headers of the rows, before their cells: the week numbers of the month view. null for none */
    readonly rowHeaders = input<readonly string[] | null>(null);

    /** The value in the table that corresponds to today. */
    readonly todayValue = input<number | null>(null);

    /** The values in the table that are selected: one in the single mode, 'from' and 'to' in the range modes. */
    readonly selectedValues = input<(number | null)[]>([]);

    /** The select mode of the picker */
    readonly selectMode = input<NgxSelectMode>('single');

    /** Whether the cells are disabled: they take no clicks or focus */
    readonly disabled = input(false, { transform: booleanAttribute });

    /**
     * Whether a click on a cell selects its value, so that the range modes show the range it would make
     * under the pointer and on the focused cell. A view whose cells only open another view shows none.
     */
    readonly previews = input(false, { transform: booleanAttribute });

    /** Emits when a calendar cell is selected */
    readonly selectedValueChange = output<NgxCalendarCell>();

    protected readonly tooltipId = `ngx-dt-calendar-tooltip-${nextTooltipId++}`;

    /**
     * The value of the cell under the pointer or focused. Another period of the view resets it: its first
     * cell has another label. New cells of the same period, as with new bounds, have the same one and keep it.
     */
    protected readonly pointedValue = linkedSignal<string | undefined, number | null>({
        source: computed(() => this.rows()[0]?.[0]?.ariaLabel),
        computation: () => null,
    });

    /** The cell under the pointer or focused */
    protected readonly pointedCell = computed(() => {
        const value = this.pointedValue();
        return value === null || this.disabled()
            ? null
            : (this.rows()
                  .flat()
                  .find(cell => cell.value === value) ?? null);
    });

    /**
     * The range that a click on the pointed cell would select, from its first value to its last:
     * the 'to' after a 'from' in the range mode, the other end of the rangeFrom and rangeTo modes
     */
    protected readonly previewRange = computed<[number, number] | null>(() => {
        const cell = this.pointedCell();
        if (!this.previews() || cell === null || !cell.enabled) {
            return null;
        }
        const value = cell.value;
        const [from, to] = this.selectedValues();
        switch (this.selectMode()) {
            case 'range':
                return this.hasValue(from) && !this.hasValue(to) && value >= from
                    ? [from, value]
                    : null;
            case 'rangeTo':
                return this.hasValue(from) && value >= from ? [from, value] : null;
            case 'rangeFrom':
                return this.hasValue(to) && value <= to ? [value, to] : null;
            default:
                return null;
        }
    });

    /** The hint shown now: the reason of the pointed cell that cannot be selected */
    protected readonly tooltip = computed(() => {
        const cell = this.pointedCell();
        return cell !== null && !cell.enabled ? cell.disabledReason : null;
    });

    constructor() {
        // The hint follows the pointed cell: another cell with the same reason moves it too
        effect(() => {
            this.pointedValue();
            const text = this.tooltip();
            untracked(() => (text === null ? this.tooltipRef?.detach() : this.showTooltip()));
        });
        inject(DestroyRef).onDestroy(() => this.tooltipRef?.dispose());
    }

    protected pointCell(cell: NgxCalendarCell, event: Event): void {
        this.pointedElement = event.currentTarget as HTMLElement;
        this.pointedValue.set(cell.value);
    }

    protected leaveCell(cell: NgxCalendarCell): void {
        if (this.pointedValue() === cell.value) {
            this.pointedValue.set(null);
        }
    }

    /** Whether the cell is in the range that a click on the pointed cell would select */
    protected isInPreview(value: number): boolean {
        const range = this.previewRange();
        return range !== null && value >= range[0] && value <= range[1];
    }

    protected isPreviewStart(value: number): boolean {
        const range = this.previewRange();
        return range !== null && value === range[0];
    }

    protected isPreviewEnd(value: number): boolean {
        const range = this.previewRange();
        return range !== null && value === range[1];
    }

    /** Whether the cell is the pointed end of the previewed range */
    protected isPreviewPointed(value: number): boolean {
        return this.previewRange() !== null && value === this.pointedValue();
    }

    /** Whether the cell has the hint shown now: it describes the cell */
    protected hasTooltip(cell: NgxCalendarCell): boolean {
        return this.tooltip() !== null && cell.value === this.pointedValue();
    }

    protected selectCell(cell: NgxCalendarCell): void {
        if (!this.disabled()) {
            this.selectedValueChange.emit(cell);
        }
    }

    protected isActiveCell(rowIndex: number, colIndex: number): boolean {
        return rowIndex * this.numCols() + colIndex === this.activeCell();
    }

    protected isSelected(value: number): boolean {
        const [from, to] = this.selectedValues();
        return value === from || (this.isInRangeMode && value === to);
    }

    /** Whether the cell is in the selected range, its ends included */
    protected isInRange(value: number): boolean {
        if (!this.isInRangeMode) {
            return false;
        }
        const [from, to] = this.selectedValues();
        return this.hasValue(from) && this.hasValue(to)
            ? value >= from && value <= to
            : value === from || value === to;
    }

    protected isRangeFrom(value: number): boolean {
        return this.isInRangeMode && value === this.selectedValues()[0];
    }

    protected isRangeTo(value: number): boolean {
        return this.isInRangeMode && value === this.selectedValues()[1];
    }

    /** Moves the focus to the active cell after the next render */
    focusActiveCell(): void {
        focusActiveCell(this.elmRef.nativeElement, this.injector);
    }

    /** Shows the hint in an overlay at the pointed cell: the picker and its dialog do not cut it */
    private showTooltip(): void {
        const origin = this.pointedElement;
        if (origin === null) {
            return;
        }
        if (this.tooltipRef === null) {
            this.tooltipPosition = this.overlay
                .position()
                .flexibleConnectedTo(origin)
                .withPositions(TOOLTIP_POSITIONS)
                .withFlexibleDimensions(false)
                .withPush(true)
                .withViewportMargin(8);
            this.tooltipRef = this.overlay.create({
                positionStrategy: this.tooltipPosition,
                scrollStrategy: this.overlay.scrollStrategies.reposition(),
                panelClass: 'ngx-dt-calendar-tooltip-pane',
                direction: this.dir ?? undefined,
            });
            this.tooltipPortal = new TemplatePortal(this.tooltipTemplate(), this.viewContainerRef);
        } else {
            this.tooltipPosition!.setOrigin(origin);
        }
        if (!this.tooltipRef.hasAttached()) {
            this.tooltipRef.attach(this.tooltipPortal!);
        }
        // The hint of another cell has another text and size: it is placed once it is rendered
        afterNextRender(
            () => {
                if (this.tooltipRef?.hasAttached()) {
                    this.tooltipRef.updatePosition();
                }
            },
            { injector: this.injector },
        );
    }

    private get isInRangeMode(): boolean {
        return this.selectMode() !== 'single';
    }

    private hasValue(value: number | null | undefined): value is number {
        return value !== null && value !== undefined;
    }
}
