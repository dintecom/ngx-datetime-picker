// The helpers of the specs: fake DOM events, based on @angular/cdk/testing
import {
    DOWN_ARROW,
    END,
    ENTER,
    ESCAPE,
    HOME,
    LEFT_ARROW,
    PAGE_DOWN,
    PAGE_UP,
    RIGHT_ARROW,
    SPACE,
    UP_ARROW,
} from '@angular/cdk/keycodes';
import { OutputRef } from '@angular/core';
import { outputToObservable } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { NgxCalendar } from './lib/date-time/calendar';
import { NgxDateTime } from './lib/date-time/date-time';
import { NgxDateTimeInline } from './lib/date-time/date-time-inline';
import { NgxDateTimeInput } from './lib/date-time/date-time-input';
import { NgxDateTimeTrigger } from './lib/date-time/date-time-trigger';
import { NgxMonthView } from './lib/date-time/month-view';
import { NgxMultiYearView } from './lib/date-time/multi-year-view';
import { NgxTimer } from './lib/date-time/timer';
import { NgxYearView } from './lib/date-time/year-view';
import { createFields } from './lib/utils/date-fields';

/** The months of the native Date, for the dates of the specs */
export const JAN = 0,
    FEB = 1,
    MAR = 2,
    APR = 3,
    MAY = 4,
    JUN = 5,
    JUL = 6,
    AUG = 7,
    SEP = 8,
    OCT = 9,
    NOV = 10,
    DEC = 11;

/** The date and time on the clock that the calendar and the timer work with, for the dates of the specs */
export const fields = createFields;

/** The components and directives of the library, for the test components */
export const NGX_DATE_TIME_IMPORTS = [
    NgxDateTime,
    NgxDateTimeInline,
    NgxDateTimeInput,
    NgxDateTimeTrigger,
    NgxCalendar,
    NgxMonthView,
    NgxYearView,
    NgxMultiYearView,
    NgxTimer,
] as const;

/**
 * Replaces element.animate(): an animation ends when the test calls finish(), not after a time.
 * It is for the tests of the enter and leave animations, which enable the animations of the TestBed.
 */
export function mockAnimations(): { finish(): void } {
    let running: (() => void)[] = [];
    vi.spyOn(HTMLElement.prototype, 'animate').mockImplementation(() => {
        const finished = new Promise<void>(resolve => running.push(resolve));
        return { finished, cancel: vi.fn() } as unknown as Animation;
    });
    return {
        finish: () => {
            const animations = running;
            running = [];
            animations.forEach(end => end());
        },
    };
}

/** Resolves on the next emission of the output: the tests wait for an event that comes after an animation */
export function nextEmission<T>(output: OutputRef<T>): Promise<T> {
    return firstValueFrom(outputToObservable(output));
}

/** Dispatches the event on the node: a node the test did not find fails the test with a clear message */
export function dispatchEvent(node: Node | Window | null | undefined, event: Event): Event {
    if (!node) {
        throw new Error(`No element to dispatch the ${event.type} event on`);
    }
    node.dispatchEvent(event);
    return event;
}

export function dispatchFakeEvent(
    node: Node | Window | null | undefined,
    type: string,
    canBubble?: boolean,
): Event {
    return dispatchEvent(node, createFakeEvent(type, canBubble));
}

export function createFakeEvent(type: string, canBubble = false, cancelable = true): Event {
    return new Event(type, { bubbles: canBubble, cancelable });
}

/** The key codes that browsers still give with the keys, the CDK reads them */
const KEY_CODES: Record<string, number> = {
    ArrowLeft: LEFT_ARROW,
    ArrowRight: RIGHT_ARROW,
    ArrowUp: UP_ARROW,
    ArrowDown: DOWN_ARROW,
    Home: HOME,
    End: END,
    PageUp: PAGE_UP,
    PageDown: PAGE_DOWN,
    Enter: ENTER,
    ' ': SPACE,
    Escape: ESCAPE,
};

export function dispatchKeyboardEvent(
    node: Node | null | undefined,
    type: string,
    key: string,
    target?: Element | null,
): KeyboardEvent {
    return dispatchEvent(node, createKeyboardEvent(type, key, target)) as KeyboardEvent;
}

/** A keyboard event as a browser makes it: the key, and its keyCode */
export function createKeyboardEvent(
    type: string,
    key: string,
    target?: Element | null,
    init: KeyboardEventInit = {},
): KeyboardEvent {
    const event = new KeyboardEvent(type, { bubbles: true, cancelable: true, key, ...init });
    const keyCode = KEY_CODES[key] ?? 0;

    // The constructor does not take the keyCode, and the target is set on dispatch only
    Object.defineProperties(event, {
        keyCode: { get: () => keyCode },
        ...(target ? { target: { get: () => target } } : {}),
    });

    return event;
}

export function dispatchMouseEvent(
    node: Node | null | undefined,
    type: string,
    x = 0,
    y = 0,
    event = createMouseEvent(type, x, y),
): MouseEvent {
    return dispatchEvent(node, event) as MouseEvent;
}

export function createMouseEvent(type: string, x = 0, y = 0, button = 0): MouseEvent {
    const event = new MouseEvent(type, {
        bubbles: true,
        cancelable: false,
        detail: 0,
        screenX: x,
        screenY: y,
        clientX: x,
        clientY: y,
        button,
    });

    // `initMouseEvent` doesn't allow us to pass the `buttons` and
    // defaults it to 0 which looks like a fake event.
    Object.defineProperty(event, 'buttons', { get: () => 1 });

    return event;
}
