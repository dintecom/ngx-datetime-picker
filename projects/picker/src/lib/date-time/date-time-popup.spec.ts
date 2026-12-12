import { Overlay } from '@angular/cdk/overlay';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NGX_DATE_TIME_IMPORTS } from '../../test-helpers';
import { provideNgxNativeDateAdapter } from './adapters/native-date/provide-native-date-adapter';
import { NgxDateTime } from './date-time';

@Component({
    imports: [NGX_DATE_TIME_IMPORTS],
    template: `
        <div [style.height.px]="above"></div>
        <input [ngxDateTime]="picker" />
        <ngx-date-time #picker panelClass="sized-popup" [scrollStrategy]="reposition" />
        <div style="height: 3000px"></div>
    `,
})
class ScrolledPage {
    /** The input is near the bottom of the viewport: the popup opens above it */
    readonly above = innerHeight - 60;
    readonly reposition = inject(Overlay).scrollStrategies.reposition();
}

describe('the popup of the picker', () => {
    // The specs have no styles of the picker: the popup gets the size of a styled one
    const style = document.createElement('style');
    style.textContent = '.sized-popup { width: 300px; height: 360px; overflow: hidden; }';

    beforeEach(() => document.head.append(style));

    afterEach(() => {
        style.remove();
        window.scrollTo(0, 0);
    });

    it('should keep its side when the page scrolls, as the datepicker of Material', async () => {
        TestBed.configureTestingModule({ providers: [provideNgxNativeDateAdapter()] });
        const fixture = TestBed.createComponent(ScrolledPage);
        fixture.detectChanges();
        const input: HTMLInputElement = fixture.nativeElement.querySelector('input');

        fixture.debugElement.children
            .map(child => child.componentInstance)
            .find((instance): instance is NgxDateTime<Date> => instance instanceof NgxDateTime)!
            .open();
        fixture.detectChanges();
        await fixture.whenStable();
        const pane = document.querySelector('.ngx-dt-popup')!;
        expect(pane.getBoundingClientRect().bottom).toBeLessThanOrEqual(
            input.getBoundingClientRect().top + 1,
        );

        // The input goes up to the top of the viewport: there is room below it now
        window.scrollBy(0, innerHeight - 160);
        await new Promise(resolve => requestAnimationFrame(resolve));
        await fixture.whenStable();

        expect(input.getBoundingClientRect().top).toBeLessThan(200);
        expect(pane.getBoundingClientRect().bottom).toBeLessThanOrEqual(
            input.getBoundingClientRect().top + 1,
        );
    });
});
