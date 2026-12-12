import { Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl } from '@angular/forms';

/** The value of a form control as a signal, for a template. Call it where inject() works, as in a field of a component. */
export function controlValue<T>(control: AbstractControl<T>): Signal<T> {
    return toSignal(control.valueChanges, { initialValue: control.value });
}
