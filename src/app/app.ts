import { ViewportScroller } from '@angular/common';
import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Adapters } from './demos/adapters';
import { AdvancedConfig } from './demos/advanced-config';
import { AutoSelect } from './demos/auto-select';
import { BasicUsage } from './demos/basic-usage';
import { Calendars } from './demos/calendars';
import { CustomOptions } from './demos/custom-options';
import { EventsCallbacks } from './demos/events-callbacks';
import { InlinePicker } from './demos/inline-picker';
import { LazyLocaleProviders } from './demos/lazy-locale-providers';
import { Localization } from './demos/localization';
import { PickerModes } from './demos/picker-modes';
import { RangeSelection } from './demos/range-selection';

/** The name of the demo: the header and the title of the page show it */
const APP_NAME = '@dintecom/ngx-datetime-picker';

type DemoTab =
    | 'basic'
    | 'range'
    | 'inline'
    | 'advanced'
    | 'events'
    | 'modes'
    | 'options'
    | 'localization'
    | 'adapters'
    | 'calendars'
    | 'lazy-providers'
    | 'auto-select';

interface Demo {
    id: DemoTab;
    label: string;
    icon: string;
}

@Component({
    selector: 'app-root',
    imports: [
        BasicUsage,
        RangeSelection,
        InlinePicker,
        AdvancedConfig,
        EventsCallbacks,
        PickerModes,
        CustomOptions,
        Localization,
        Adapters,
        LazyLocaleProviders,
        AutoSelect,
        Calendars,
    ],
    template: `
        <div class="app-container">
            <header class="app-header" #header>
                <div class="header-content">
                    <div class="logo">
                        <span class="logo-icon" aria-hidden="true">📅</span>
                        <!-- A narrow screen breaks the name after the scope, not at a hyphen -->
                        <h1 class="logo-text">
                            @for (part of appNameParts; track $index) {
                                @if (!$first) {
                                    /
                                    <wbr />
                                }
                                <span class="logo-part">{{ part }}</span>
                            }
                        </h1>
                    </div>
                    <div class="header-subtitle">Comprehensive Examples & Documentation</div>
                </div>
            </header>

            <nav class="demo-nav" aria-label="Demos">
                <div class="nav-content">
                    @for (demo of demos; track demo.id) {
                        <button
                            class="nav-item"
                            [class.active]="currentDemo() === demo.id"
                            [attr.aria-current]="currentDemo() === demo.id ? 'page' : null"
                            (click)="selectDemo(demo.id)"
                        >
                            <span class="nav-icon" aria-hidden="true">{{ demo.icon }}</span>
                            <span class="nav-label">{{ demo.label }}</span>
                            @if (currentDemo() === demo.id) {
                                <span class="nav-indicator"></span>
                            }
                        </button>
                    }
                </div>
            </nav>

            <main class="main-content">
                @switch (currentDemo()) {
                    @case ('basic') {
                        <app-basic-usage />
                    }
                    @case ('range') {
                        <app-range-selection />
                    }
                    @case ('inline') {
                        <app-inline-picker />
                    }
                    @case ('advanced') {
                        <app-advanced-config />
                    }
                    @case ('events') {
                        <app-events-callbacks />
                    }
                    @case ('modes') {
                        <app-picker-modes />
                    }
                    @case ('options') {
                        <app-custom-options />
                    }
                    @case ('localization') {
                        <app-localization />
                    }
                    @case ('adapters') {
                        <app-adapters />
                    }
                    @case ('calendars') {
                        <app-calendars />
                    }
                    @case ('lazy-providers') {
                        <app-lazy-locale-providers />
                    }
                    @case ('auto-select') {
                        <app-auto-select />
                    }
                }
            </main>

            <footer class="app-footer">
                <div class="footer-content">
                    <div class="footer-links">
                        <a href="https://github.com/dintecom/ngx-datetime-picker" target="_blank">
                            📦 GitHub
                        </a>
                        <a
                            href="https://www.npmjs.com/package/@dintecom/ngx-datetime-picker"
                            target="_blank"
                        >
                            📚 NPM
                        </a>
                        <a
                            href="https://github.com/dintecom/ngx-datetime-picker/issues"
                            target="_blank"
                        >
                            🐛 Issues
                        </a>
                    </div>
                    <div class="footer-info">
                        Built with ❤️ using Angular • Provider-based architecture
                    </div>
                </div>
            </footer>
        </div>
    `,
    styles: [
        `
            :host {
                display: block;
                min-height: 100vh;
            }

            .app-container {
                display: flex;
                flex-direction: column;
                min-height: 100vh;
            }

            .app-header {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                padding: 2rem 1rem;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
            }

            .header-content {
                max-width: 1200px;
                margin: 0 auto;
                text-align: center;
            }

            .logo {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 1rem;
                margin-bottom: 0.5rem;
            }

            .logo-icon {
                font-size: 3rem;
            }

            .logo-text {
                margin: 0;
                font-size: 2.5rem;
                font-weight: bold;
                text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
            }

            .logo-part {
                white-space: nowrap;
            }

            .header-subtitle {
                font-size: 1.2rem;
                opacity: 0.9;
            }

            .demo-nav {
                background: white;
                box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
                position: sticky;
                top: 0;
                z-index: 100;
            }

            .nav-content {
                display: flex;
                overflow-x: auto;
                scrollbar-width: thin;
            }

            .nav-content::-webkit-scrollbar {
                height: 4px;
            }

            .nav-content::-webkit-scrollbar-track {
                background: #f1f1f1;
            }

            .nav-content::-webkit-scrollbar-thumb {
                background: #888;
                border-radius: 2px;
            }

            .nav-item {
                position: relative;
                flex: 1 1 0;
                min-width: max-content;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 0.25rem;
                padding: 1rem 0.5rem;
                background: transparent;
                border: none;
                cursor: pointer;
                transition: all 0.3s ease;
                color: #666;
                white-space: nowrap;
            }

            .nav-item:hover {
                background: #f5f5f5;
                color: #667eea;
            }

            .nav-item.active {
                background: #eceffd;
                color: #4f5bd5;
            }

            .nav-icon {
                font-size: 1.5rem;
            }

            .nav-label {
                font-size: 0.9rem;
            }

            .nav-indicator {
                position: absolute;
                bottom: 0;
                left: 0;
                right: 0;
                height: 3px;
                background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
                border-radius: 3px 3px 0 0;
            }

            .main-content {
                flex: 1;
                background: white;
                min-height: 600px;
            }

            .app-footer {
                background: #2c3e50;
                color: white;
                padding: 2rem 1rem;
            }

            .footer-content {
                max-width: 1200px;
                margin: 0 auto;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 1rem;
            }

            .footer-links {
                display: flex;
                gap: 2rem;
            }

            .footer-links a {
                color: white;
                text-decoration: none;
                transition: opacity 0.2s;
            }

            .footer-links a:hover {
                opacity: 0.8;
            }

            .footer-info {
                font-size: 0.9rem;
                opacity: 0.8;
            }

            @media (max-width: 768px) {
                .logo-text {
                    font-size: 1.8rem;
                }

                .header-subtitle {
                    font-size: 1rem;
                }

                .nav-item {
                    padding: 0.75rem 1rem;
                }

                .nav-icon {
                    font-size: 1.25rem;
                }

                .nav-label {
                    font-size: 0.8rem;
                }

                .footer-links {
                    flex-direction: column;
                    gap: 0.5rem;
                    text-align: center;
                }
            }
        `,
    ],
})
export class App {
    private readonly viewportScroller = inject(ViewportScroller);
    private readonly header = viewChild.required<ElementRef<HTMLElement>>('header');
    private readonly title = inject(Title);

    protected readonly appNameParts = APP_NAME.split('/');

    protected readonly currentDemo = signal<DemoTab>('basic');

    protected readonly demos: Demo[] = [
        { id: 'basic', label: 'Basic Usage', icon: '📅' },
        { id: 'range', label: 'Range Selection', icon: '📊' },
        { id: 'modes', label: 'Picker Modes', icon: '🎈' },
        { id: 'inline', label: 'Inline Picker', icon: '📌' },
        { id: 'auto-select', label: 'Auto-Select', icon: '⚡' },
        { id: 'advanced', label: 'Advanced Config', icon: '⚙️' },
        { id: 'options', label: 'Month & Year', icon: '🗓️' },
        { id: 'events', label: 'Events', icon: '📡' },
        { id: 'localization', label: 'Localization', icon: '🌍' },
        { id: 'lazy-providers', label: 'Locale per Component', icon: '🗺️' },
        { id: 'adapters', label: 'Date Adapters', icon: '🔄' },
        { id: 'calendars', label: 'Calendars', icon: '📆' },
    ];

    /** The label of the open tab */
    private readonly currentLabel = computed(
        () => this.demos.find(demo => demo.id === this.currentDemo())?.label,
    );

    constructor() {
        // The title of the page names the open tab, as the page of a site would
        effect(() => this.title.setTitle(`${this.currentLabel()} · ${APP_NAME}`));
    }

    /**
     * Shows the demo of the tab from its start. When the header is scrolled away and the tabs stick to the top,
     * the page stays so: the demo starts right under the tabs.
     */
    protected selectDemo(id: DemoTab): void {
        this.currentDemo.set(id);
        const headerHeight = this.header().nativeElement.offsetHeight;
        const [x, y] = this.viewportScroller.getScrollPosition();
        if (y > headerHeight) {
            this.viewportScroller.scrollToPosition([x, headerHeight]);
        }
    }
}
