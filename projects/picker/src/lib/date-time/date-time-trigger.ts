import { computed, Directive, effect, ElementRef, inject, input, Renderer2 } from '@angular/core';
import { NgxDateTime } from './date-time';
import { optionalBooleanInput } from './date-time-base';

@Directive({
    selector: '[ngxDateTimeTrigger]',
    host: {
        '(click)': 'handleClickOnHost($event)',
        '[class.ngx-dt-trigger-disabled]': 'isDisabled()',
    },
})
export class NgxDateTimeTrigger<T> {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly renderer = inject(Renderer2);

    /** The picker the trigger opens */
    readonly ngxDateTimeTrigger = input<NgxDateTime<T> | null | undefined>(null);

    /** Whether the trigger is disabled, see isDisabled for the state in use */
    readonly disabled = input<boolean | undefined, unknown>(undefined, {
        transform: optionalBooleanInput,
    });

    /** Whether the trigger is disabled: the disabled input, otherwise the state of the picker */
    readonly isDisabled = computed(
        () => this.disabled() ?? this.ngxDateTimeTrigger()?.isDisabled() ?? false,
    );

    constructor() {
        // A button turns natively disabled: no clicks, no Tab stop, the :disabled styles.
        // Other elements (a span with an icon) tell the screen readers.
        // An input that is its own trigger is left alone: its disabled state is its own.
        // Not host bindings: a binding that gives null removes the attribute, and it would enable a disabled input.
        const tag = this.host.localName;
        const attribute = tag === 'button' ? 'disabled' : tag === 'input' ? null : 'aria-disabled';
        if (attribute) {
            effect(() => {
                if (this.isDisabled()) {
                    this.renderer.setAttribute(
                        this.host,
                        attribute,
                        attribute === 'disabled' ? '' : 'true',
                    );
                } else {
                    this.renderer.removeAttribute(this.host, attribute);
                }
            });
        }

        // The trigger tells the screen readers what it opens, and whether it is open.
        // The input of the picker tells that itself
        if (tag !== 'input') {
            this.renderer.setAttribute(this.host, 'aria-haspopup', 'dialog');
            effect(() => {
                const expanded = this.ngxDateTimeTrigger()?.isOpen() ?? false;
                this.renderer.setAttribute(this.host, 'aria-expanded', String(expanded));
            });
        }
    }

    protected handleClickOnHost(event: Event): void {
        const picker = this.ngxDateTimeTrigger();
        if (picker && !this.isDisabled()) {
            picker.open();
            event.stopPropagation();
        }
    }
}
