import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, Routes, TitleStrategy } from '@angular/router';

/** The name of the demo: the header and the title of the page show it */
export const APP_NAME = '@dintecom/ngx-datetime-picker';

/** A tab of the demo: its path, Basic Usage is the root */
export interface Demo {
    path: string;
    label: string;
    icon: string;
    loadComponent: NonNullable<Routes[number]['loadComponent']>;
}

export const DEMOS: readonly Demo[] = [
    {
        path: '',
        label: 'Basic Usage',
        icon: '📅',
        loadComponent: () => import('./demos/basic-usage').then(m => m.BasicUsage),
    },
    {
        path: 'range-selection',
        label: 'Range Selection',
        icon: '📊',
        loadComponent: () => import('./demos/range-selection').then(m => m.RangeSelection),
    },
    {
        path: 'picker-modes',
        label: 'Picker Modes',
        icon: '🎈',
        loadComponent: () => import('./demos/picker-modes').then(m => m.PickerModes),
    },
    {
        path: 'inline-picker',
        label: 'Inline Picker',
        icon: '📌',
        loadComponent: () => import('./demos/inline-picker').then(m => m.InlinePicker),
    },
    {
        path: 'auto-select',
        label: 'Auto-Select',
        icon: '⚡',
        loadComponent: () => import('./demos/auto-select').then(m => m.AutoSelect),
    },
    {
        path: 'advanced-config',
        label: 'Advanced Config',
        icon: '⚙️',
        loadComponent: () => import('./demos/advanced-config').then(m => m.AdvancedConfig),
    },
    {
        path: 'month-year',
        label: 'Month & Year',
        icon: '🗓️',
        loadComponent: () => import('./demos/custom-options').then(m => m.CustomOptions),
    },
    {
        path: 'events',
        label: 'Events',
        icon: '📡',
        loadComponent: () => import('./demos/events-callbacks').then(m => m.EventsCallbacks),
    },
    {
        path: 'localization',
        label: 'Localization',
        icon: '🌍',
        loadComponent: () => import('./demos/localization').then(m => m.Localization),
    },
    {
        path: 'locale-per-component',
        label: 'Locale per Component',
        icon: '🗺️',
        loadComponent: () =>
            import('./demos/lazy-locale-providers').then(m => m.LazyLocaleProviders),
    },
    {
        path: 'date-adapters',
        label: 'Date Adapters',
        icon: '🔄',
        loadComponent: () => import('./demos/adapters').then(m => m.Adapters),
    },
    {
        path: 'calendars',
        label: 'Calendars',
        icon: '📆',
        loadComponent: () => import('./demos/calendars').then(m => m.Calendars),
    },
];

/** A tab for each demo; a path that is not a tab says so */
export const routes: Routes = [
    ...DEMOS.map(({ path, label, loadComponent }) => ({
        path,
        title: label,
        loadComponent,
        pathMatch: 'full' as const,
    })),
    {
        path: '**',
        title: 'Page Not Found',
        loadComponent: () => import('./not-found').then(m => m.NotFound),
    },
];

/** The title of the page names the open tab, as the page of a site would */
@Injectable()
export class DemoTitleStrategy extends TitleStrategy {
    private readonly title = inject(Title);

    override updateTitle(snapshot: RouterStateSnapshot): void {
        const label = this.buildTitle(snapshot);
        this.title.setTitle(label ? `${label} · ${APP_NAME}` : APP_NAME);
    }
}
