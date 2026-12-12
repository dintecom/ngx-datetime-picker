import { Component, computed, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
    NgxDateTime,
    NgxDateTimeInline,
    NgxDateTimeInput,
    NgxDateTimeTrigger,
} from '../../../projects/picker/src/public-api';
import { Code, html, scss } from '../code';

const DAY = 24 * 60 * 60 * 1000;

/** A day from today, at noon */
function day(offset: number): Date {
    const date = new Date(Date.now() + offset * DAY);
    date.setHours(12, 0, 0, 0);
    return date;
}

/** A day of a month from this one, at noon: the day 0 of a month is the last day of the month before */
function dayOfMonth(months: number, date: number): Date {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth() + months, date, 12);
}

/** The shapes of the dates in the playground: the values of calendar-date-shape */
const DATE_SHAPES = { circle: '999px', rounded: '8px', square: '0' } as const;
type DateShape = keyof typeof DATE_SHAPES;

/** The tokens of the dark playground: the surface and the text, the primary stays the chosen one */
const DARK_TOKENS = {
    surface: '#424242',
    'on-surface': '#fff',
    'tooltip-background-color': 'rgba(97, 97, 97, 0.92)',
};

const CODE = {
    where: [
        scss`// The whole application
:root {
  --ngx-dt-primary: #00796b;
}

// The pickers inside an element: the inline ones, the popups of a panelClass
.brand-theme {
  --ngx-dt-primary: #00796b;
}`,
        html`
            <!-- An inline picker is in the page: the class of an element around it -->
            <div class="brand-theme">
                <ngx-date-time-inline [formControl]="date" />
            </div>

            <!-- A popup and a dialog are overlays: the class goes on their pane -->
            <ngx-date-time #picker panelClass="brand-theme" />
        `,
    ],
    brand: scss`.brand-theme {
  --ngx-dt-primary: #00796b;
  --ngx-dt-on-primary: #fff;
}`,
    dark: scss`@use '@dintecom/ngx-datetime-picker/theming' as ngx-dt;

.dark-theme {
  @include ngx-dt.overrides(ngx-dt.$dark-tokens);
}

// The set, to change one of its tokens:
// (primary: #9fa8da, on-primary: rgba(0, 0, 0, 0.87), surface: #424242,
//  on-surface: #fff, tooltip-background-color: rgba(97, 97, 97, 0.92))`,
    material: scss`@use '@angular/material' as mat;
@use '@dintecom/ngx-datetime-picker/theming' as ngx-dt;

html {
  @include mat.theme((color: mat.$azure-palette, typography: Roboto));
  // The colors, the corners and the font of the Material theme
  @include ngx-dt.overrides(ngx-dt.$material-tokens);
}`,
    shapes: scss`@use '@dintecom/ngx-datetime-picker/theming' as ngx-dt;

.square-theme {
  @include ngx-dt.overrides((
    calendar-date-shape: 8px, // the dates and the ends of a range: a length, not a percentage
    control-shape: 6px,       // the period button, the inputs of the timer, AM/PM
    surface-shape: 12px,      // the popup, the dialog, the inline picker, the hint
  ));
}

.compact-theme {
  // The size of the whole picker: its parts are in em
  @include ngx-dt.overrides((container-text-size: 0.85rem));
}`,
    parts: scss`@use '@dintecom/ngx-datetime-picker/theming' as ngx-dt;

.parts-theme {
  @include ngx-dt.overrides((
    calendar-date-in-range-state-background-color: #ffe0b2,
    calendar-date-preview-state-background-color: #fff3e0,
    calendar-date-preview-state-outline-color: #ef6c00,
    calendar-date-today-outline-color: #ef6c00,
    calendar-date-disabled-state-hatch-color: rgba(198, 40, 40, 0.25),
    calendar-header-text-color: #ef6c00,
    tooltip-background-color: #bf360c,
  ));
}`,
    panel: [
        html`
            <ngx-date-time
                #picker
                pickerMode="dialog"
                backdropClass="custom-backdrop"
                panelClass="custom-panel"
            />
        `,
        scss`// In the global styles: the backdrop and the pane are not in the view of the component
@use '@dintecom/ngx-datetime-picker/theming' as ngx-dt;

.custom-backdrop {
  background-color: rgba(103, 58, 183, 0.5);
  backdrop-filter: blur(4px);
}

// The tokens of the picker on the pane: its colors follow them
.custom-panel {
  @include ngx-dt.overrides((
    container-background: linear-gradient(135deg, #667eea 0%, #764ba2 100%),
    dialog-container-shape: 12px,
    surface: #764ba2,
    on-surface: white,
    primary: white,
    on-primary: #764ba2,
    calendar-date-selected-state-text-color: #764ba2,
    calendar-header-text-color: rgba(255, 255, 255, 0.7),
  ));
}

// A frame that the tokens do not give: a rule with one class more than the one of the picker
.custom-panel .ngx-dt-container {
  border: 2px solid #9575cd;
}`,
    ],
};

@Component({
    selector: 'app-theming',
    imports: [
        Code,
        ReactiveFormsModule,
        NgxDateTime,
        NgxDateTimeInline,
        NgxDateTimeInput,
        NgxDateTimeTrigger,
    ],
    template: `
        <div class="demo-container">
            <h2 class="demo-title">🎨 Theming</h2>
            <p class="demo-description">
                The look of the picker is a set of CSS variables, its tokens
                <code>--ngx-dt-*</code>
                . The base ones, as
                <code>primary</code>
                and
                <code>surface</code>
                , color all the parts; the ones of a part, as
                <code>calendar-date-in-range-state-background-color</code>
                , change that part only. The components bring their styles: nothing is imported but
                the tokens a theme sets.
                <a href="https://github.com/dintecom/ngx-datetime-picker#theming" target="_blank">
                    All the tokens
                </a>
            </p>

            <section class="demo-section">
                <h3>🎛️ Playground</h3>
                <p class="hint">
                    The tokens on an element around an inline picker, and the CSS they make. The
                    picker has all its parts: a range with the time, AM/PM, the week numbers and the
                    hatched dates that cannot be selected: before the min, the last day of the
                    previous month, and past the longest range of 14 days from the 20th. Point at a
                    hatched date for its hint, at a later date for the preview of the range; the
                    arrows go to the months around.
                </p>
                <div class="playground">
                    <div class="playground-controls">
                        <label>
                            primary
                            <input
                                type="color"
                                [value]="primary()"
                                (input)="primary.set(valueOf($event))"
                            />
                        </label>
                        <label>
                            <input
                                type="checkbox"
                                [checked]="dark()"
                                (change)="dark.set(checkedOf($event))"
                            />
                            dark surface
                        </label>
                        <label>
                            surface-shape: {{ corner() }}px
                            <input
                                type="range"
                                min="0"
                                max="24"
                                [value]="corner()"
                                (input)="corner.set(+valueOf($event))"
                            />
                        </label>
                        <div class="input-group">
                            <label for="playground-shape">calendar-date-shape:</label>
                            <select
                                id="playground-shape"
                                (change)="dateShape.set($any(valueOf($event)))"
                            >
                                @for (shape of dateShapes; track shape) {
                                    <option [value]="shape" [selected]="shape === dateShape()">
                                        {{ shape }}
                                    </option>
                                }
                            </select>
                        </div>
                        <label>
                            container-text-size: {{ size() }}rem
                            <input
                                type="range"
                                min="0.75"
                                max="1.25"
                                step="0.05"
                                [value]="size()"
                                (input)="size.set(+valueOf($event))"
                            />
                        </label>
                    </div>
                    <div [style]="playgroundStyle()">
                        <ngx-date-time-inline
                            selectMode="range"
                            pickerType="dateTime"
                            hour12Timer
                            showCalendarWeeks
                            [min]="playgroundMin"
                            [maxRange]="{ days: 14 }"
                            [formControl]="playgroundRange"
                        />
                    </div>
                </div>
                <app-code [code]="playgroundCode()" />
            </section>

            <section class="demo-section">
                <h3>📍 Where to Set the Tokens</h3>
                <p class="hint">
                    The tokens are inherited, as the color of a text: on
                    <code>:root</code>
                    for the whole application, on the class of a theme for the pickers inside it. A
                    popup and a dialog are overlays at the end of the page, not inside their picker:
                    their class is the
                    <code>panelClass</code>
                    of the picker, which is on their pane.
                </p>
                <app-code [code]="code.where" />
            </section>

            <section class="demo-section">
                <h3>🌈 A Color of the Brand</h3>
                <p class="hint">
                    <code>primary</code>
                    colors the selected dates, the range, AM/PM and the buttons; the band of the
                    range and its preview are shares of it.
                </p>
                <div class="theme-row">
                    <div class="brand-theme">
                        <ngx-date-time-inline
                            selectMode="range"
                            pickerType="dateTime"
                            [formControl]="brandRange"
                        />
                    </div>
                    <div class="input-group">
                        <label for="brand-popup">The popup with the same class:</label>
                        <input
                            id="brand-popup"
                            [formControl]="brandDate"
                            [ngxDateTime]="brandPicker"
                            [ngxDateTimeTrigger]="brandPicker"
                            placeholder="Open the popup"
                        />
                        <ngx-date-time #brandPicker panelClass="brand-theme" />
                    </div>
                </div>
                <app-code [code]="code.brand" />
            </section>

            <section class="demo-section">
                <h3>🌙 Dark Theme</h3>
                <p class="hint">
                    The set
                    <code>ngx-dt.$dark-tokens</code>
                    of the Sass theming: a darker surface, a white text and a lighter primary. The
                    lines, the hover and the disabled dates are shares of the text, so they follow.
                </p>
                <div class="theme-row dark-stage">
                    <div class="dark-theme">
                        <ngx-date-time-inline
                            selectMode="range"
                            pickerType="dateTime"
                            hour12Timer
                            [min]="min"
                            [formControl]="darkRange"
                        />
                    </div>
                    <div class="input-group">
                        <label for="dark-popup">The popup with the same class:</label>
                        <input
                            id="dark-popup"
                            [formControl]="darkDate"
                            [ngxDateTime]="darkPicker"
                            [ngxDateTimeTrigger]="darkPicker"
                            placeholder="Open the popup"
                        />
                        <ngx-date-time #darkPicker panelClass="dark-theme" />
                    </div>
                </div>
                <app-code [code]="code.dark" />
            </section>

            <section class="demo-section">
                <h3>🅼 Angular Material</h3>
                <p class="hint">
                    <code>ngx-dt.$material-tokens</code>
                    takes the colors, the corners and the font of a Material 3 theme from the
                    <code>--mat-sys-*</code>
                    variables of
                    <code>mat.theme</code>
                    . This demo has no Material: the class of the example sets the variables of the
                    azure palette itself.
                </p>
                <div class="theme-row">
                    <div class="material-theme">
                        <ngx-date-time-inline
                            selectMode="range"
                            pickerType="date"
                            [formControl]="materialRange"
                        />
                    </div>
                    <div class="input-group">
                        <label for="material-popup">The popup with the same class:</label>
                        <input
                            id="material-popup"
                            [formControl]="materialDate"
                            [ngxDateTime]="materialPicker"
                            [ngxDateTimeTrigger]="materialPicker"
                            placeholder="Open the popup"
                        />
                        <ngx-date-time #materialPicker panelClass="material-theme" />
                    </div>
                </div>
                <app-code [code]="code.material" />
            </section>

            <section class="demo-section">
                <h3>🔷 Shapes and Size</h3>
                <p class="hint">
                    <code>calendar-date-shape</code>
                    is the shape of the dates and of the ends of a range, the corners are
                    <code>control-shape</code>
                    and
                    <code>surface-shape</code>
                    .
                    <code>container-text-size</code>
                    makes the whole picker smaller or larger.
                </p>
                <div class="theme-row">
                    <div class="square-theme">
                        <ngx-date-time-inline
                            selectMode="range"
                            pickerType="dateTime"
                            [formControl]="squareRange"
                        />
                    </div>
                    <div class="compact-theme">
                        <ngx-date-time-inline pickerType="date" [formControl]="compactDate" />
                    </div>
                </div>
                <app-code [code]="code.shapes" />
            </section>

            <section class="demo-section">
                <h3>🧩 The Tokens of a Part</h3>
                <p class="hint">
                    A token of a part changes it alone: the band of the range, its preview under the
                    pointer, the ring of today, the hatching of the dates before the min, the
                    weekdays and the hint of a date that cannot be selected. Point at a hatched date
                    or at a date after the start of the range.
                </p>
                <div class="theme-row">
                    <div class="parts-theme">
                        <ngx-date-time-inline
                            selectMode="range"
                            pickerType="date"
                            [min]="min"
                            [formControl]="partsRange"
                        />
                    </div>
                </div>
                <app-code [code]="code.parts" />
            </section>

            <section class="demo-section">
                <h3>🖼️ Backdrop and Panel Classes</h3>
                <p class="hint">
                    <code>backdropClass</code>
                    is on the backdrop,
                    <code>panelClass</code>
                    on the overlay pane, in the popup and in the dialog alike. The tokens color the
                    picker; a rule of
                    <code>.ngx-dt-container</code>
                    adds what they do not give, as a border. The styles of the picker come after the
                    global ones of the application, so the rule has one class more than the rule of
                    the picker. Give the border, the shadow or the background to
                    <code>.ngx-dt-container</code>
                    , not to the pane, so that they play the animations of the picker.
                </p>
                <div class="input-group">
                    <label for="styled">Styled dialog:</label>
                    <input
                        id="styled"
                        [formControl]="styledDate"
                        [ngxDateTime]="styledPicker"
                        [ngxDateTimeTrigger]="styledPicker"
                        placeholder="Click to see custom styling"
                    />
                    <ngx-date-time
                        #styledPicker
                        pickerMode="dialog"
                        backdropClass="custom-backdrop"
                        panelClass="custom-panel"
                    />
                </div>
                <app-code [code]="code.panel" />
            </section>
        </div>
    `,
    styles: `
        :host {
            --demo-width: 1000px;
            --demo-accent: #3f51b5;
            --demo-tint: #e8eaf6;
            --demo-ink: #1a237e;
        }

        .playground,
        .theme-row {
            display: flex;
            flex-wrap: wrap;
            gap: 1.5rem;
            align-items: flex-start;
            margin-bottom: 1rem;
        }

        .playground-controls {
            display: grid;
            gap: 0.75rem;
            min-width: 14rem;
            font-size: 0.9rem;

            /* As the label of the select, an input group of the demo */
            label {
                display: grid;
                gap: 0.25rem;
                font-weight: 500;
                color: #555;
            }

            label:has(input[type='checkbox']) {
                display: flex;
                align-items: center;
                gap: 0.5rem;
            }

            input[type='color'] {
                width: 4rem;
                height: 2rem;
                padding: 0;
            }
        }

        .dark-stage {
            padding: 1rem;
            border-radius: 8px;
            background: #212121;
            color: #eee;

            label {
                color: #eee;
            }
        }
    `,
})
export class Theming {
    protected readonly code = CODE;
    protected readonly dateShapes = Object.keys(DATE_SHAPES) as DateShape[];

    /** The dates before it are hatched: they cannot be selected */
    protected readonly min = day(-3);

    protected readonly primary = signal('#3f51b5');
    protected readonly dark = signal(false);
    protected readonly corner = signal(4);
    protected readonly dateShape = signal<DateShape>('circle');
    protected readonly size = signal(1);

    /** The tokens of the playground, without the prefix */
    private readonly playgroundTokens = computed<Record<string, string>>(() => ({
        primary: this.primary(),
        ...(this.dark() ? DARK_TOKENS : {}),
        'surface-shape': `${this.corner()}px`,
        'calendar-date-shape': DATE_SHAPES[this.dateShape()],
        'container-text-size': `${this.size()}rem`,
    }));

    protected readonly playgroundStyle = computed(() =>
        Object.fromEntries(
            Object.entries(this.playgroundTokens()).map(([name, value]) => [
                `--ngx-dt-${name}`,
                value,
            ]),
        ),
    );

    protected readonly playgroundCode = computed(() => {
        const lines = Object.entries(this.playgroundTokens()).map(
            ([name, value]) => `  --ngx-dt-${name}: ${value};`,
        );
        return scss`.my-theme {\n${lines.join('\n')}\n}`;
    });

    /**
     * The bounds of the playground, in any month: the min is the last day of the previous month and the range
     * starts on the 20th, so that the longest range ends in the next month. The arrows go to both months
     */
    protected readonly playgroundMin = dayOfMonth(0, 0);

    /** The start only: the calendar bounds the end by the longest range, a pointed date previews it */
    protected readonly playgroundRange = new FormControl<(Date | null)[]>([
        dayOfMonth(0, 20),
        null,
    ]);
    protected readonly brandRange = new FormControl<(Date | null)[]>([day(0), day(3)]);
    protected readonly brandDate = new FormControl<Date | null>(null);
    protected readonly darkRange = new FormControl<(Date | null)[]>([day(0), day(5)]);
    protected readonly darkDate = new FormControl<Date | null>(null);
    protected readonly materialRange = new FormControl<(Date | null)[]>([day(1), day(6)]);
    protected readonly materialDate = new FormControl<Date | null>(null);
    protected readonly squareRange = new FormControl<(Date | null)[]>([day(-2), day(2)]);
    protected readonly compactDate = new FormControl<Date | null>(day(0));
    protected readonly partsRange = new FormControl<(Date | null)[]>([day(-1), null]);
    protected readonly styledDate = new FormControl<Date | null>(null);

    protected valueOf(event: Event): string {
        return (event.target as HTMLInputElement).value;
    }

    protected checkedOf(event: Event): boolean {
        return (event.target as HTMLInputElement).checked;
    }
}
