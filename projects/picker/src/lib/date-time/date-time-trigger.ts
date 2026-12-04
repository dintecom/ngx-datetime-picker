import { booleanAttribute, computed, Directive, ElementRef, inject, input } from '@angular/core';
import { OwlDateTime } from './date-time';

@Directive({
    selector: '[owlDateTimeTrigger]',
    host: {
        '(click)': 'handleClickOnHost($event)',
        '[class.owl-dt-trigger-disabled]': 'isDisabled()',
        // A button turns natively disabled: no clicks, no Tab stop, the :disabled styles
        '[attr.disabled]': 'isButton && isDisabled() ? "" : null',
        // Other elements (a span with an icon) tell the screen readers. The disabled state of an input is its own
        '[attr.aria-disabled]': '!isButton && !isInput && isDisabled() ? "true" : null'
    }
})
export class OwlDateTimeTrigger<T> {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    protected readonly isButton = this.host.localName === 'button';

    protected readonly isInput = this.host.localName === 'input';

    /** The picker the trigger opens */
    readonly owlDateTimeTrigger = input<OwlDateTime<T> | null | undefined>(null);

    /** Whether the trigger is disabled, see isDisabled for the state in use */
    readonly disabled = input<boolean | undefined, unknown>(undefined, {
        transform: value => (value === undefined ? undefined : booleanAttribute(value))
    });

    /** Whether the trigger is disabled: the disabled input, otherwise the state of the picker */
    readonly isDisabled = computed(
        () => this.disabled() ?? this.owlDateTimeTrigger()?.isDisabled() ?? false
    );

    handleClickOnHost(event: Event): void {
        const picker = this.owlDateTimeTrigger();
        if (picker && !this.isDisabled()) {
            picker.open();
            event.stopPropagation();
        }
    }
}
