import { Directionality } from '@angular/cdk/bidi';
import { coerceArray } from '@angular/cdk/coercion';
import { DEFAULT_DIALOG_CONFIG, Dialog, DialogConfig, DialogRef } from '@angular/cdk/dialog';
import {
    FlexibleConnectedPositionStrategy,
    Overlay,
    OverlayConfig,
    OverlayRef,
    ScrollStrategy,
} from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
    afterNextRender,
    booleanAttribute,
    Component,
    computed,
    DOCUMENT,
    effect,
    forwardRef,
    inject,
    Injector,
    input,
    OnDestroy,
    output,
    runInInjectionContext,
    signal,
    untracked,
    ViewContainerRef,
} from '@angular/core';
import { merge, Subject, Subscription } from 'rxjs';
import { filter, take } from 'rxjs/operators';
import { withTimeOf } from '../utils/date-fields';
import {
    dateOfFields,
    endDateOf,
    NgxDateTimeBase,
    NgxPickerMode,
    NgxPickerType,
    NgxSelectMode,
    optionalBooleanInput,
    rangeEnds,
    startDateOf,
} from './date-time-base';
import { NgxDateTimeContainer } from './date-time-container';
import { NgxDateTimeInput } from './date-time-input';
import { NgxDateTimeIntl } from './date-time-intl';

/**
 * The picker of an input: it opens as a popup at the input, or as a dialog.
 * It has no view of its own, its content is NgxDateTimeContainer in an overlay.
 */
@Component({
    selector: 'ngx-date-time',
    exportAs: 'ngxDateTime',
    template: '',
    providers: [{ provide: NgxDateTimeBase, useExisting: forwardRef(() => NgxDateTime) }],
})
export class NgxDateTime<T> extends NgxDateTimeBase<T> implements OnDestroy {
    private readonly overlay = inject(Overlay);
    private readonly viewContainerRef = inject(ViewContainerRef);
    private readonly dialog = inject(Dialog);
    /** The dialog config of the project, the dialog mode follows it */
    private readonly dialogDefaults = inject(DEFAULT_DIALOG_CONFIG, { optional: true });
    /** The direction of the place of the picker: the popup and the dialog take it */
    private readonly dir = inject(Directionality, { optional: true });
    private readonly injector = inject(Injector);
    private readonly document = inject(DOCUMENT);
    private readonly pickerIntl = inject(NgxDateTimeIntl);

    /** Custom class for the picker backdrop. Global option. */
    readonly backdropClass = input<string | string[]>(this.options.backdropClass);

    /** Custom class for the picker overlay pane. Global option. */
    readonly panelClass = input<string | string[]>(this.options.panelClass);

    /** The date to open the calendar to initially, see startDate for the one in use. */
    readonly startAt = input<T | null, unknown>(null, { transform: this.toDate });

    /** The end date to set for range calendar, see endDate for the one in use. */
    readonly endAt = input<T | null, unknown>(null, { transform: this.toDate });

    /** What the picker shows: the calendar and the timer ('dateTime'), the calendar only ('date') or the timer only ('time') */
    readonly pickerType = input<NgxPickerType>('dateTime');

    /** Whether the picker opens as a popup or as a dialog. Global option. */
    readonly pickerMode = input<'popup' | 'dialog', NgxPickerMode>(this.options.pickerMode, {
        transform: mode => (mode === 'popup' ? 'popup' : 'dialog'),
    });

    /** Whether the date time picker should be disabled, see isDisabled for the state in use. */
    readonly disabled = input<boolean | undefined, unknown>(undefined, {
        transform: optionalBooleanInput,
    });

    /** Opens and closes the picker, see isOpen for its state. */
    readonly opened = input(false, { transform: booleanAttribute });

    /**
     * The scroll strategy when the picker is open, see https://material.angular.dev/cdk/overlay/overview#scroll-strategies.
     * The popup defaults to the scrollStrategy global option (block),
     * the dialog to the dialog config of the project.
     */
    readonly scrollStrategy = input<ScrollStrategy | undefined>(undefined);

    /** Emits when the picker starts to open: its enter animation starts */
    readonly beforePickerOpen = output<void>();

    /** Emits when the picker is open: its enter animation is done */
    readonly afterPickerOpen = output<void>();

    /** Emits at the start of close(): the leave animation starts */
    readonly beforePickerClose = output<void>();

    /** Emits when the picker is closed, with the selected value: its leave animation is done */
    readonly afterPickerClosed = output<T | (T | null)[] | null>();

    /** Emits at the start of open(), before the picker is created */
    readonly pickerOpening = output<void>();

    /** Emits the year selected in the multi-year view. It is not a change of the selected date. */
    readonly yearSelected = output<T>();

    /** Emits the month selected in the year view. It is not a change of the selected date. */
    readonly monthSelected = output<T>();

    /** Emits the date clicked in the month view */
    readonly dateSelected = output<T>();

    /** Emits the selected value when it is confirmed, the input takes it */
    readonly confirmSelectedChange = new Subject<T | (T | null)[]>();

    private readonly _dtInput = signal<NgxDateTimeInput<T> | null>(null);

    /** The input that this picker is associated with */
    get dtInput(): NgxDateTimeInput<T> | null {
        return this._dtInput();
    }

    private readonly _opened = signal(false);

    /** Whether the picker is open: from afterPickerOpen until afterPickerClosed */
    readonly isOpen = this._opened.asReadonly();

    private readonly _opening = signal(false);

    /** Whether the picker is being opened: from open() until afterPickerOpen. */
    get opening(): boolean {
        return this._opening();
    }

    private readonly _closing = signal(false);

    /** Whether the picker is being closed: from close() until afterPickerClosed. */
    get closing(): boolean {
        return this._closing();
    }

    /** Whether the picker is disabled: the disabled input, or the state of the input element */
    readonly isDisabled = computed(() => this.disabled() ?? this._dtInput()?.isDisabled() ?? false);

    readonly selected = signal<T | null>(null);

    readonly selecteds = signal<(T | null)[]>([]);

    readonly selectMode = computed<NgxSelectMode>(() => this._dtInput()?.selectMode() ?? 'single');

    /** The minimum selectable date. */
    readonly minDateTime = computed(() => this._dtInput()?.minDate() ?? null);

    /** The maximum selectable date. */
    readonly maxDateTime = computed(() => this._dtInput()?.maxDate() ?? null);

    /** @docs-private */
    readonly minFields = computed(() => this._dtInput()?.minFields() ?? null);

    /** @docs-private */
    readonly maxFields = computed(() => this._dtInput()?.maxFields() ?? null);

    readonly dateTimeFilter = computed(() => this._dtInput()?.ngxDateTimeFilter() ?? null);

    /** The longest range: maxRange of the input, or of its ngxDateTimeRange */
    readonly maxRange = computed(() => this._dtInput()?.maxRangeInUse() ?? null);

    /**
     * The date to open the calendar to initially: the startAt input,
     * otherwise the value of the input (the 'from' one in the range modes).
     */
    readonly startDate = computed<T | null>(() => {
        const dtInput = this._dtInput();
        return (
            this.startAt() ??
            (dtInput
                ? startDateOf(dtInput.selectMode(), dtInput.currentValue(), dtInput.currentValues())
                : null)
        );
    });

    /** The end date for range calendar: the endAt input, otherwise the 'to' value of the input */
    readonly endDate = computed<T | null>(() => {
        const dtInput = this._dtInput();
        return (
            this.endAt() ??
            (dtInput
                ? endDateOf(dtInput.selectMode(), dtInput.currentValue(), dtInput.currentValues())
                : null)
        );
    });

    private pickerContainer: NgxDateTimeContainer<T> | null = null;
    private popupRef: OverlayRef | null = null;
    private dialogRef: DialogRef<unknown, NgxDateTimeContainer<T>> | null = null;

    /** The subscription to the value of the input */
    private dtInputSub = Subscription.EMPTY;

    /** The subscriptions of the open picker: to its container, its popup or its dialog */
    private openSubscriptions = new Subscription();

    /** Whether the leave animation plays: open() then ends the closing at once */
    private leaving = false;

    /** Whether the dialog is asking to close: its closePredicate is closing the picker */
    private dialogClosing = false;

    /** The element that was focused before the picker was opened */
    private focusedElementBeforeOpen: HTMLElement | null = null;

    constructor() {
        super();

        // The opened input opens and closes the picker
        effect(() => {
            const open = this.opened();
            untracked(() => (open ? this.open() : this.close()));
        });
    }

    ngOnDestroy(): void {
        // Destroying is not closing: the overlay and the subscriptions are released,
        // afterPickerClosed is not emitted, and a pending close does not complete.
        this.disposeOverlayResources();
        this._opened.set(false);
        this.dtInputSub.unsubscribe();
        this.confirmSelectedChange.complete();
    }

    registerInput(input: NgxDateTimeInput<T>): void {
        if (this._dtInput()) {
            throw Error('NgxDateTimePicker: A picker can only be associated with a single input.');
        }
        if (input.dateTimeAdapter !== this.dateTimeAdapter) {
            throw Error(
                'NgxDateTimePicker: The input and its picker have different date adapters. Put both of them inside ' +
                    'the element of the adapter directive (ngxIsoStringAdapter) or of the component that provides it.',
            );
        }

        this._dtInput.set(input);
        this.dtInputSub = input.valueChange.subscribe(value => {
            if (Array.isArray(value)) {
                this.selecteds.set(value);
            } else {
                this.selected.set(value);
            }
        });
    }

    /** Releases an input that is destroyed, so that the one created in its place can register */
    unregisterInput(input: NgxDateTimeInput<T>): void {
        if (this._dtInput() === input) {
            this.dtInputSub.unsubscribe();
            this._dtInput.set(null);
        }
    }

    open(): void {
        if (this.leaving && !this.isDisabled()) {
            // Opened while the leave animation plays: the closing ends at once, without the rest of it
            this.finishClose();
        }
        if (this._opened() || this._opening() || this._closing() || this.isDisabled()) {
            return;
        }

        const dtInput = this._dtInput();
        if (!dtInput) {
            throw Error('Attempted to open an DateTimePicker with no associated input.');
        }

        this._opening.set(true);
        this.pickerOpening.emit();
        this.focusedElementBeforeOpen = this.document.activeElement as HTMLElement | null;

        // The selection starts from the value of the input
        if (this.isInSingleMode) {
            this.selected.set(dtInput.currentValue());
        } else {
            this.selecteds.set(dtInput.currentValues());
        }

        // With startAt, the selected date takes its time, so that the timer opens at that time
        const selected = this.selected();
        const startAt = this.startAt();
        if (selected !== null && startAt !== null && this.pickerType() !== 'date') {
            const adapter = this.dateTimeAdapter;
            this.selected.set(
                dateOfFields(
                    adapter,
                    withTimeOf(adapter.toFields(selected), adapter.toFields(startAt)),
                    selected,
                ),
            );
        }

        const container =
            this.pickerMode() === 'dialog' ? this.openAsDialog() : this.openAsPopup(dtInput);
        this.pickerContainer = container;

        // A picker that closes while it is opening emits no more open events
        this.openSubscriptions.add(
            container.beforePickerOpenedStream.pipe(take(1)).subscribe(() => {
                if (!this._closing()) {
                    this.beforePickerOpen.emit();
                }
            }),
        );
        this.openSubscriptions.add(
            container.pickerOpenedStream.pipe(take(1)).subscribe(() => {
                if (this._closing()) {
                    return;
                }
                this._opening.set(false);
                this._opened.set(true);
                this.afterPickerOpen.emit();
            }),
        );
        this.openSubscriptions.add(container.hidePickerStream.subscribe(() => this.close()));
        this.openSubscriptions.add(
            container.confirmSelectedStream.subscribe(() => this.confirmSelect()),
        );
    }

    /** Selects the given date or dates. The popup with the calendar only confirms a complete selection at once. */
    select(date: T | (T | null)[]): void {
        if (Array.isArray(date)) {
            this.selecteds.set(date.map(this.toDate));
        } else {
            this.selected.set(this.toDate(date));
        }

        if (!this.confirmsOnSelect()) {
            return;
        }

        const [from, to] = rangeEnds(this.selecteds());
        const complete = {
            single: this.selected() !== null,
            range: from !== null && to !== null,
            rangeFrom: from !== null,
            rangeTo: to !== null,
        };
        if (complete[this.selectMode()]) {
            this.confirmSelect();
        }
    }

    /** Closes the picker: plays the leave animation, then removes the popup or the dialog. */
    close(): void {
        // Detaching the popup calls close() again, the closing events are emitted once.
        // A picker that is still opening closes too: a dialog waits for it to close.
        if ((!this._opened() && !this._opening()) || this._closing()) {
            return;
        }

        this._closing.set(true);
        this.beforePickerClose.emit();

        const container = this.pickerContainer;
        const leave = container?.animateLeave();
        if (!leave) {
            this.finishClose();
            return;
        }
        this.leaving = true;
        leave.then(() => {
            // A picker that was destroyed or opened again during the animation has released this container
            if (this.pickerContainer === container) {
                this.finishClose();
            }
        });
    }

    /** Gives the selected value to the input and closes the picker */
    confirmSelect(): void {
        if (this.isInSingleMode) {
            this.confirmSelectedChange.next(
                this.selected() ?? this.startDate() ?? this.dateTimeAdapter.now(),
            );
        } else {
            this.confirmSelectedChange.next(this.selecteds());
        }

        this.close();
    }

    /** Removes the popup or the dialog, restores the focus and emits afterPickerClosed */
    private finishClose(): void {
        this.leaving = false;
        this.disposeOverlayResources();

        // The open events are not emitted any more for a picker closed while opening
        this._opening.set(false);

        // The element that takes the focus back may open the picker on focus: the focus event comes
        // at once, while the picker is still closing, so it does not open again.
        if (typeof this.focusedElementBeforeOpen?.focus === 'function') {
            this.focusedElementBeforeOpen.focus();
        }
        this.focusedElementBeforeOpen = null;

        this._closing.set(false);
        this._opened.set(false);
        this.afterPickerClosed.emit(this.isInSingleMode ? this.selected() : this.selecteds());
    }

    /** Releases the popup or the dialog and the subscriptions to them. It emits no event of the picker. */
    private disposeOverlayResources(): void {
        this.openSubscriptions.unsubscribe();
        this.openSubscriptions = new Subscription();
        this.pickerContainer = null;

        this.popupRef?.dispose();
        this.popupRef = null;

        // The dialog is released first: its closePredicate lets a released dialog close.
        // A dialog that asks to close closes itself
        const dialogRef = this.dialogRef;
        this.dialogRef = null;
        if (!this.dialogClosing) {
            dialogRef?.close();
        }
    }

    /**
     * Opens the picker as a dialog: a CDK dialog with the ngx-dt-dialog class on its pane.
     * It takes the dialog config of the project (DEFAULT_DIALOG_CONFIG) for all that is not set here,
     * so there must be no keys with undefined: they would hide the ones of that config.
     */
    private openAsDialog(): NgxDateTimeContainer<T> {
        const defaults = this.dialogDefaults;
        const backdropClass = coerceArray(this.backdropClass());
        const scrollStrategy = this.scrollStrategy();

        const config: DialogConfig<unknown, DialogRef<unknown, NgxDateTimeContainer<T>>> = {
            // The container focuses its active cell or its timer itself
            autoFocus: false,
            ariaModal: true,
            panelClass: [
                ...coerceArray(defaults?.panelClass ?? []),
                'ngx-dt-dialog',
                ...coerceArray(this.panelClass()),
            ],
            // The container injects the picker through it
            viewContainerRef: this.viewContainerRef,
            // Escape, a backdrop click, navigation: the picker closes the dialog after its leave animation.
            // Without the animation the picker is closed at once, and the dialog closes itself.
            closePredicate: (result, dialogConfig, component) => {
                if (!this.dialogRef) {
                    return true;
                }
                if (
                    defaults?.closePredicate &&
                    !defaults.closePredicate(result, dialogConfig, component)
                ) {
                    return false;
                }
                this.dialogClosing = true;
                this.close();
                this.dialogClosing = false;
                return !this.dialogRef;
            },
        };
        if (backdropClass.length) {
            config.backdropClass = [
                ...coerceArray(defaults?.backdropClass || 'cdk-overlay-dark-backdrop'),
                ...backdropClass,
            ];
        }
        if (scrollStrategy) {
            config.scrollStrategy = scrollStrategy;
        }
        const ariaLabel = this.pickerIntl.labels().pickerLabel;
        if (ariaLabel) {
            config.ariaLabel = ariaLabel;
        }
        if (this.dir) {
            config.direction = this.dir.value;
        }

        const dialogRef = this.dialog.open<unknown, unknown, NgxDateTimeContainer<T>>(
            NgxDateTimeContainer,
            config,
        );
        this.dialogRef = dialogRef;

        // Whatever else closes the dialog closes the picker
        this.openSubscriptions.add(dialogRef.closed.subscribe(() => this.close()));

        // open() has created the container
        return dialogRef.componentInstance!;
    }

    /** Opens the picker as a popup at the input. The popup takes the inputs of the picker as they are now. */
    private openAsPopup(dtInput: NgxDateTimeInput<T>): NgxDateTimeContainer<T> {
        const positionStrategy = this.createPopupPositionStrategy(dtInput);
        const popupRef = this.overlay.create(
            new OverlayConfig({
                positionStrategy,
                hasBackdrop: true,
                backdropClass: [
                    'cdk-overlay-transparent-backdrop',
                    ...coerceArray(this.backdropClass()),
                ],
                scrollStrategy:
                    this.scrollStrategy() ??
                    runInInjectionContext(this.injector, this.options.scrollStrategy),
                panelClass: ['ngx-dt-popup', ...coerceArray(this.panelClass())],
                direction: this.dir ?? undefined,
            }),
        );
        this.popupRef = popupRef;

        this.openSubscriptions.add(
            merge(
                popupRef.backdropClick(),
                popupRef.detachments(),
                popupRef
                    .keydownEvents()
                    .pipe(
                        filter(
                            event =>
                                event.key === 'Escape' || (event.altKey && event.key === 'ArrowUp'),
                        ),
                    ),
            ).subscribe(() => this.close()),
        );

        // The container injects the picker through the view container
        const container = popupRef.attach(
            new ComponentPortal<NgxDateTimeContainer<T>>(
                NgxDateTimeContainer,
                this.viewContainerRef,
            ),
        ).instance;

        // The position depends on the size of the calendar, which is there after the render. It stays then:
        // the popup follows the input on a scroll and does not jump to another side, as the datepicker of Material
        afterNextRender(
            () => {
                popupRef.updatePosition();
                positionStrategy.withLockedPosition();
            },
            { injector: this.injector },
        );

        return container;
    }

    /**
     * Below the input or above it, at its start or at its end. A popup that fits nowhere is pushed into the viewport.
     * The positions of the datepicker of Material.
     */
    private createPopupPositionStrategy(
        dtInput: NgxDateTimeInput<T>,
    ): FlexibleConnectedPositionStrategy {
        return this.overlay
            .position()
            .flexibleConnectedTo(dtInput.elementRef)
            .withTransformOriginOn('.ngx-dt-container')
            .withFlexibleDimensions(false)
            .withViewportMargin(8)
            .withPositions([
                { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
                { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
                { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top' },
                { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom' },
            ]);
    }
}
