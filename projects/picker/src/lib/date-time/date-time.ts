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
    ViewContainerRef
} from '@angular/core';
import { coerceArray } from '@angular/cdk/coercion';
import { DEFAULT_DIALOG_CONFIG, Dialog, DialogConfig, DialogRef } from '@angular/cdk/dialog';
import { Overlay, OverlayConfig, OverlayRef, PositionStrategy, ScrollStrategy } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { merge, Subject, Subscription } from 'rxjs';
import { filter, take } from 'rxjs/operators';
import { OwlDateTimeContainer } from './date-time-container';
import { OwlDateTimeInput } from './date-time-input';
import { OwlDateTimeBase, PickerMode, PickerType, SelectMode } from './date-time-base';

/**
 * The picker of an input: it opens as a popup at the input, or as a dialog.
 * It has no view of its own, its content is OwlDateTimeContainer in an overlay.
 */
@Component({
    selector: 'owl-date-time',
    exportAs: 'owlDateTime',
    template: '',
    providers: [{ provide: OwlDateTimeBase, useExisting: forwardRef(() => OwlDateTime) }]
})
export class OwlDateTime<T> extends OwlDateTimeBase<T> implements OnDestroy {
    private readonly overlay = inject(Overlay);
    private readonly viewContainerRef = inject(ViewContainerRef);
    private readonly dialog = inject(Dialog);
    /** The dialog config of the project, the dialog mode follows it */
    private readonly dialogDefaults = inject(DEFAULT_DIALOG_CONFIG, { optional: true });
    private readonly injector = inject(Injector);
    private readonly document = inject(DOCUMENT);

    /** Custom class for the picker backdrop. Global option. */
    readonly backdropClass = input<string | string[]>(this.options.backdropClass);

    /** Custom class for the picker overlay pane. Global option. */
    readonly panelClass = input<string | string[]>(this.options.panelClass);

    /** The date to open the calendar to initially, see startDate for the one in use. */
    readonly startAt = input<T | null, unknown>(null, { transform: this.toDate });

    /** The end date to set for range calendar, see endDate for the one in use. */
    readonly endAt = input<T | null, unknown>(null, { transform: this.toDate });

    /** What the picker shows: 'both' the calendar and the timer, the 'calendar' only or the 'timer' only */
    readonly pickerType = input<PickerType>('both');

    /** Whether the picker opens as a popup or as a dialog. Global option. */
    readonly pickerMode = input<PickerMode, PickerMode>(this.options.pickerMode, {
        transform: mode => (mode === 'popup' ? 'popup' : 'dialog')
    });

    /** Whether the date time picker should be disabled, see isDisabled for the state in use. */
    readonly disabled = input<boolean | undefined, unknown>(undefined, {
        transform: value => (value === undefined ? undefined : booleanAttribute(value))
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

    /** Emits when the picker starts to close: its leave animation starts */
    readonly beforePickerClose = output<void>();

    /** Emits when the picker is closed, with the selected value: its leave animation is done */
    readonly afterPickerClosed = output<T | (T | null)[] | null>();

    /** Emits at the start of open(), before the picker is created */
    readonly pickerOpening = output<void>();

    /** Emits at the start of close(), before the picker is destroyed */
    readonly pickerClosing = output<void>();

    /** Emits the year selected in the multi-year view. It is not a change of the selected date. */
    readonly yearSelected = output<T>();

    /** Emits the month selected in the year view. It is not a change of the selected date. */
    readonly monthSelected = output<T>();

    /** Emits the date clicked in the month view */
    readonly dateSelected = output<T>();

    /** Emits the selected value when it is confirmed, the input takes it */
    readonly confirmSelectedChange = new Subject<T | (T | null)[]>();

    private readonly _dtInput = signal<OwlDateTimeInput<T> | null>(null);

    /** The input that this picker is associated with */
    get dtInput(): OwlDateTimeInput<T> | null {
        return this._dtInput();
    }

    private readonly _opened = signal(false);

    /** Whether the picker is open: from afterPickerOpen until afterPickerClosed */
    readonly isOpen = this._opened.asReadonly();

    private _opening = false;

    /** Whether the picker is being opened: from open() until afterPickerOpen. */
    get opening(): boolean {
        return this._opening;
    }

    private _closing = false;

    /** Whether the picker is being closed: from close() until afterPickerClosed. */
    get closing(): boolean {
        return this._closing;
    }

    /** Whether the picker is disabled: the disabled input, or the state of the input element */
    readonly isDisabled = computed(() => this.disabled() ?? this._dtInput()?.isDisabled() ?? false);

    readonly selected = signal<T | null>(null);

    readonly selecteds = signal<(T | null)[]>([]);

    readonly selectMode = computed<SelectMode>(() => this._dtInput()?.selectMode() ?? 'single');

    /** The minimum selectable date. */
    readonly minDateTime = computed(() => this._dtInput()?.minDate() ?? null);

    /** The maximum selectable date. */
    readonly maxDateTime = computed(() => this._dtInput()?.maxDate() ?? null);

    readonly dateTimeFilter = computed(() => this._dtInput()?.owlDateTimeFilter() ?? null);

    /**
     * The date to open the calendar to initially: the startAt input,
     * otherwise the value of the input (the 'from' one in the range modes).
     */
    readonly startDate = computed<T | null>(() => {
        const startAt = this.startAt();
        if (startAt !== null) {
            return startAt;
        }

        const dtInput = this._dtInput();
        if (!dtInput) {
            return null;
        }
        switch (dtInput.selectMode()) {
            case 'single':
                return dtInput.currentValue();
            case 'range':
            case 'rangeFrom':
                return dtInput.currentValues()[0] ?? null;
            case 'rangeTo':
                return dtInput.currentValues()[1] ?? null;
        }
    });

    /** The end date for range calendar: the endAt input, otherwise the 'to' value of the input */
    readonly endDate = computed<T | null>(() => {
        const endAt = this.endAt();
        if (endAt !== null) {
            return endAt;
        }

        const dtInput = this._dtInput();
        if (!dtInput) {
            return null;
        }
        switch (dtInput.selectMode()) {
            case 'single':
                return dtInput.currentValue();
            case 'range':
            case 'rangeFrom':
                return dtInput.currentValues()[1] ?? null;
            default:
                return null;
        }
    });

    private pickerContainer: OwlDateTimeContainer<T> | null = null;
    private popupRef: OverlayRef | null = null;
    private dialogRef: DialogRef<unknown, OwlDateTimeContainer<T>> | null = null;

    /** The subscription to the value of the input */
    private dtInputSub = Subscription.EMPTY;

    /** The subscriptions of the open picker: to its container, its popup or its dialog */
    private openSubscriptions = new Subscription();

    /** Whether the picker is destroyed: a leave animation that ends after it must not close it */
    private destroyed = false;

    /** Whether the leave animation plays: open() then ends the closing at once */
    private leaving = false;

    /** Whether the dialog may close now: the leave animation is done */
    private dialogClosable = false;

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
        this.destroyed = true;
        this.disposeOverlayResources();
        this._opened.set(false);
        this.dtInputSub.unsubscribe();
        this.confirmSelectedChange.complete();
    }

    registerInput(input: OwlDateTimeInput<T>): void {
        if (this._dtInput()) {
            throw Error('A Owl DateTimePicker can only be associated with a single input.');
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
    unregisterInput(input: OwlDateTimeInput<T>): void {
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
        if (this._opened() || this._opening || this._closing || this.isDisabled()) {
            return;
        }

        const dtInput = this._dtInput();
        if (!dtInput) {
            throw Error('Attempted to open an DateTimePicker with no associated input.');
        }

        this._opening = true;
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
        if (selected !== null && startAt !== null && this.pickerType() !== 'calendar') {
            this.selected.set(
                this.dateTimeAdapter.createDate(
                    this.dateTimeAdapter.getYear(selected),
                    this.dateTimeAdapter.getMonth(selected),
                    this.dateTimeAdapter.getDate(selected),
                    this.dateTimeAdapter.getHours(startAt),
                    this.dateTimeAdapter.getMinutes(startAt),
                    this.dateTimeAdapter.getSeconds(startAt)
                )
            );
        }

        const container = this.pickerMode() === 'dialog' ? this.openAsDialog() : this.openAsPopup(dtInput);
        this.pickerContainer = container;

        // A picker that closes while it is opening emits no more open events
        this.openSubscriptions.add(
            container.beforePickerOpenedStream.pipe(take(1)).subscribe(() => {
                if (!this._closing) {
                    this.beforePickerOpen.emit();
                }
            })
        );
        this.openSubscriptions.add(
            container.pickerOpenedStream.pipe(take(1)).subscribe(() => {
                if (this._closing) {
                    return;
                }
                this._opening = false;
                this._opened.set(true);
                this.afterPickerOpen.emit();
            })
        );
        this.openSubscriptions.add(container.hidePickerStream.subscribe(() => this.close()));
        this.openSubscriptions.add(container.confirmSelectedStream.subscribe(() => this.confirmSelect()));
    }

    /** Selects the given date or dates. The popup with the calendar only confirms a complete selection at once. */
    select(date: T | (T | null)[]): void {
        if (Array.isArray(date)) {
            this.selecteds.set([...date]);
        } else {
            this.selected.set(date);
        }

        if (this.pickerMode() === 'dialog' || this.pickerType() !== 'calendar') {
            return;
        }

        const [from = null, to = null] = this.selecteds();
        const complete = {
            single: this.selected() !== null,
            range: from !== null && to !== null,
            rangeFrom: from !== null,
            rangeTo: to !== null
        };
        if (complete[this.selectMode()]) {
            this.confirmSelect();
        }
    }

    /** Closes the picker: plays the leave animation, then removes the popup or the dialog. */
    close(): void {
        // Detaching the popup calls close() again, the closing events are emitted once.
        // A picker that is still opening closes too: a dialog waits for it to close.
        if ((!this._opened() && !this._opening) || this._closing) {
            return;
        }

        this._closing = true;
        this.pickerClosing.emit();
        this.beforePickerClose.emit();

        const container = this.pickerContainer;
        const leave = container?.animateLeave();
        if (!leave) {
            this.finishClose();
            return;
        }
        this.leaving = true;
        leave.then(() => {
            // A picker opened during the animation has ended this closing already
            if (!this.destroyed && this.leaving && this.pickerContainer === container) {
                this.finishClose();
            }
        });
    }

    /** Gives the selected value to the input and closes the picker */
    confirmSelect(): void {
        if (this.isInSingleMode) {
            this.confirmSelectedChange.next(this.selected() ?? this.startDate() ?? this.dateTimeAdapter.now());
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
        this._opening = false;

        // The element that takes the focus back may open the picker on focus: the focus event comes
        // at once, while the picker is still closing, so it does not open again.
        if (typeof this.focusedElementBeforeOpen?.focus === 'function') {
            this.focusedElementBeforeOpen.focus();
        }
        this.focusedElementBeforeOpen = null;

        this._closing = false;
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

        if (this.dialogRef) {
            // A dialog that asks to close closes itself
            if (!this.dialogClosing) {
                this.dialogClosable = true;
                this.dialogRef.close();
                this.dialogClosable = false;
            }
            this.dialogRef = null;
        }
    }

    /**
     * Opens the picker as a dialog: a CDK dialog with the owl-dt-dialog class on its pane.
     * It takes the dialog config of the project (DEFAULT_DIALOG_CONFIG) for all that is not set here,
     * so there must be no keys with undefined: they would hide the ones of that config.
     */
    private openAsDialog(): OwlDateTimeContainer<T> {
        const defaults = this.dialogDefaults;
        const backdropClass = coerceArray(this.backdropClass());
        const scrollStrategy = this.scrollStrategy();

        const config: DialogConfig<unknown, DialogRef<unknown, OwlDateTimeContainer<T>>> = {
            // The container focuses its active cell or its timer itself
            autoFocus: false,
            panelClass: [...coerceArray(defaults?.panelClass ?? []), 'owl-dt-dialog', ...coerceArray(this.panelClass())],
            // The container injects the picker through it
            viewContainerRef: this.viewContainerRef,
            // Escape, a backdrop click, navigation: the picker closes the dialog after its leave animation.
            // Without the animation the picker is closed at once, and the dialog closes itself.
            closePredicate: (result, dialogConfig, component) => {
                if (this.dialogClosable) {
                    return true;
                }
                if (defaults?.closePredicate && !defaults.closePredicate(result, dialogConfig, component)) {
                    return false;
                }
                this.dialogClosing = true;
                this.close();
                this.dialogClosing = false;
                return !this.dialogRef;
            }
        };
        if (backdropClass.length) {
            config.backdropClass = [
                ...coerceArray(defaults?.backdropClass || 'cdk-overlay-dark-backdrop'),
                ...backdropClass
            ];
        }
        if (scrollStrategy) {
            config.scrollStrategy = scrollStrategy;
        }

        const dialogRef = this.dialog.open<unknown, unknown, OwlDateTimeContainer<T>>(
            OwlDateTimeContainer,
            config
        );
        this.dialogRef = dialogRef;

        // Whatever else closes the dialog closes the picker
        this.openSubscriptions.add(dialogRef.closed.subscribe(() => this.close()));

        // open() has created the container
        return dialogRef.componentInstance!;
    }

    /** Opens the picker as a popup at the input. The popup takes the inputs of the picker as they are now. */
    private openAsPopup(dtInput: OwlDateTimeInput<T>): OwlDateTimeContainer<T> {
        const popupRef = this.overlay.create(
            new OverlayConfig({
                positionStrategy: this.createPopupPositionStrategy(dtInput),
                hasBackdrop: true,
                backdropClass: ['cdk-overlay-transparent-backdrop', ...coerceArray(this.backdropClass())],
                scrollStrategy:
                    this.scrollStrategy() ?? runInInjectionContext(this.injector, this.options.scrollStrategy),
                panelClass: ['owl-dt-popup', ...coerceArray(this.panelClass())]
            })
        );
        this.popupRef = popupRef;

        this.openSubscriptions.add(
            merge(
                popupRef.backdropClick(),
                popupRef.detachments(),
                popupRef
                    .keydownEvents()
                    .pipe(filter(event => event.key === 'Escape' || (event.altKey && event.key === 'ArrowUp')))
            ).subscribe(() => this.close())
        );

        // The container injects the picker through the view container
        const container = popupRef.attach(
            new ComponentPortal<OwlDateTimeContainer<T>>(OwlDateTimeContainer, this.viewContainerRef)
        ).instance;

        // The position depends on the size of the calendar
        afterNextRender(() => popupRef.updatePosition(), { injector: this.injector });

        return container;
    }

    private createPopupPositionStrategy(dtInput: OwlDateTimeInput<T>): PositionStrategy {
        return this.overlay
            .position()
            .flexibleConnectedTo(dtInput.elementRef)
            .withTransformOriginOn('.owl-dt-container')
            .withFlexibleDimensions(false)
            .withPush(false)
            .withPositions([
                // Below the input and above it, at its start and at its end
                { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
                { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
                { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top' },
                { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom' },
                // Over the input, when there is no room below or above
                { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'top', offsetY: -176 },
                { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'top', offsetY: -352 }
            ]);
    }
}
