import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
    provideNgxDateTime,
    provideNgxNativeDateAdapter,
} from '../../projects/picker/src/public-api';

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideNgxNativeDateAdapter(),
        provideNgxDateTime({
            multiYear: {
                yearsPerRow: 3,
                yearRows: 5,
            },
        }),
    ],
};
