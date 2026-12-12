import { compileString } from 'sass';
import { describe, expect, it } from 'vitest';

/** The stylesheets of the components: their text by their path */
const COMPONENT_STYLES = import.meta.glob<string>('../src/lib/**/*.scss', {
    query: '?raw',
    import: 'default',
    eager: true,
});

const README = Object.values(
    import.meta.glob<string>('../../../README.md', {
        query: '?raw',
        import: 'default',
        eager: true,
    }),
)[0];

const SASS = new URL('../src/sass/', import.meta.url);

/** Compiles a stylesheet that uses the theming of the picker as an application does */
function compileTheming(source: string): string {
    return compileString(`@use 'index' as ngx-dt;\n${source}`, { url: new URL('app.scss', SASS) })
        .css;
}

/** The names of the tokens, as the stylesheets know them */
const TOKEN_NAMES = new Set(
    compileString(`@use 'tokens'; a { names: tokens.names(); }`, {
        url: new URL('names.scss', SASS),
    })
        .css.match(/names: ([^;]+);/)![1]
        .split(', '),
);

/** The tokens that a CSS text uses: its --ngx-dt- variables, not the private --_ngx-dt- ones */
function usedTokens(css: string): Set<string> {
    return new Set([...css.matchAll(/(?<![\w-])--ngx-dt-([a-z0-9-]+)/g)].map(match => match[1]));
}

describe('the theming of the picker', () => {
    it('sets the tokens as CSS variables', () => {
        const css = compileTheming(
            `.theme { @include ngx-dt.overrides((primary: #00796b, calendar-date-shape: 4px)); }`,
        );
        expect(css).toContain('--ngx-dt-primary: #00796b;');
        expect(css).toContain('--ngx-dt-calendar-date-shape: 4px;');
    });

    it('rejects a token that the picker does not have', () => {
        expect(() =>
            compileTheming(`.theme { @include ngx-dt.overrides((primry: red)); }`),
        ).toThrow(/Unknown token primry/);
    });

    it('has the tokens of its dark and Material sets', () => {
        const css = compileTheming(
            `.dark { @include ngx-dt.overrides(ngx-dt.$dark-tokens); }
             .material { @include ngx-dt.overrides(ngx-dt.$material-tokens); }`,
        );
        expect(css).toContain('--ngx-dt-surface: #424242;');
        expect(css).toContain('--ngx-dt-primary: var(--mat-sys-primary);');
    });

    it('documents each token in the README', () => {
        const theming = README.slice(README.indexOf('\n## Theming'));
        const section = theming.slice(0, theming.indexOf('\n## ', 1));
        const documented = [...section.matchAll(/^\| `([a-z0-9-]+)` +\|/gm)].map(match => match[1]);
        expect(new Set(documented)).toEqual(TOKEN_NAMES);
    });
});

describe('the stylesheets of the components', () => {
    const entries = Object.entries(COMPONENT_STYLES);

    it('are there', () => {
        expect(entries.length).toBeGreaterThan(5);
    });

    it.each(entries)('%s takes its colors from the tokens', (_path, source) => {
        const code = source.replace(/\/\/.*$/gm, '');
        expect(code).not.toMatch(/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\(|\b(?:white|black)\b/i);
    });

    it.each(entries)('%s uses the tokens of the picker only', (path, source) => {
        const css = compileString(source, { url: new URL(path, import.meta.url) }).css;
        expect([...usedTokens(css)].filter(name => !TOKEN_NAMES.has(name))).toEqual([]);
    });
});
