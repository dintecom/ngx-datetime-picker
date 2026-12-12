import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideRouter, TitleStrategy } from '@angular/router';
import {
    provideNgxDateTime,
    provideNgxNativeDateAdapter,
} from '../../projects/picker/src/public-api';
import { DemoTitleStrategy, routes } from './app.routes';

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        // The prerendered page of a tab comes to life without being drawn again; a click before that is replayed
        provideClientHydration(withEventReplay()),
        provideRouter(routes),
        { provide: TitleStrategy, useClass: DemoTitleStrategy },
        provideNgxNativeDateAdapter(),
        provideNgxDateTime({
            multiYear: {
                yearsPerRow: 3,
                yearRows: 5,
            },
        }),
    ],
};
