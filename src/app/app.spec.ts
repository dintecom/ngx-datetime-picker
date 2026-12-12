import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { App } from './app';
import { appConfig } from './app.config';

describe('App', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [App],
            // The router, the title of the tab and the date adapter of the demos
            providers: appConfig.providers,
        });
    });

    async function navigate(url: string) {
        const fixture = TestBed.createComponent(App);
        await TestBed.inject(Router).navigateByUrl(url);
        await fixture.whenStable();
        const element: HTMLElement = fixture.nativeElement;
        return {
            demo: element.querySelector('main')?.firstElementChild?.nextElementSibling?.tagName,
            activeTab: element.querySelector('.nav-item.active .nav-label')?.textContent?.trim(),
            title: TestBed.inject(Title).getTitle(),
        };
    }

    it('should show Basic Usage at the root', async () => {
        expect(await navigate('/')).toEqual({
            demo: 'APP-BASIC-USAGE',
            activeTab: 'Basic Usage',
            title: 'Basic Usage · @dintecom/ngx-datetime-picker',
        });
    });

    it('should show the demo of the path of a tab', async () => {
        expect(await navigate('/calendars')).toEqual({
            demo: 'APP-CALENDARS',
            activeTab: 'Calendars',
            title: 'Calendars · @dintecom/ngx-datetime-picker',
        });
    });

    it('should say that a path that is not a tab has no demo', async () => {
        expect(await navigate('/no-such-tab')).toEqual({
            demo: 'APP-NOT-FOUND',
            activeTab: undefined,
            title: 'Page Not Found · @dintecom/ngx-datetime-picker',
        });
        expect(TestBed.inject(Router).url).toBe('/no-such-tab');
    });
});
