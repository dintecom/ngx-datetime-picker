import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** A path that is not a tab: the 404.html of the site shows it */
@Component({
    selector: 'app-not-found',
    imports: [RouterLink],
    template: `
        <div class="demo-container">
            <h2 class="demo-title">🧭 Page Not Found</h2>
            <p class="demo-description">
                There is no demo at this address. Pick a tab above or start with
                <a routerLink="/">Basic Usage</a>
            </p>
        </div>
    `,
})
export class NotFound {}
