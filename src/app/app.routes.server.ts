import { RenderMode, ServerRoute } from '@angular/ssr';
import { DEMOS } from './app.routes';

/**
 * The page of each tab is prerendered at build time: a static site, each path has its own HTML.
 * A path that is not a tab renders in the browser: the shell of the application is the 404.html of the site.
 */
export const serverRoutes: ServerRoute[] = [
    ...DEMOS.map(({ path }) => ({ path, renderMode: RenderMode.Prerender as const })),
    { path: '**', renderMode: RenderMode.Client },
];
