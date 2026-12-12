import { Component, computed, input } from '@angular/core';
import hljs from 'highlight.js/lib/core';
import scssLanguage from 'highlight.js/lib/languages/scss';
import typescriptLanguage from 'highlight.js/lib/languages/typescript';
import xmlLanguage from 'highlight.js/lib/languages/xml';

hljs.registerLanguage('typescript', typescriptLanguage);
hljs.registerLanguage('html', xmlLanguage);
hljs.registerLanguage('scss', scssLanguage);

/** A part of the code of an example, in one language */
export interface CodePart {
    readonly language: 'typescript' | 'html' | 'scss';
    readonly code: string;
}

/**
 * The code without the empty lines around it and the indentation of its lines in common:
 * Prettier writes an html`` part on the lines after the backtick, indented as the source
 */
function dedent(code: string): string {
    const lines = code
        .replace(/^\s*\n/, '')
        .trimEnd()
        .split('\n');
    const indent = Math.min(...lines.filter(line => line.trim()).map(line => line.search(/\S/)));
    return lines.map(line => line.slice(indent)).join('\n');
}

function part(language: CodePart['language']) {
    return (strings: TemplateStringsArray, ...values: unknown[]): CodePart => ({
        language,
        code: dedent(
            strings.reduce(
                (code, text, index) =>
                    code + text + (index < values.length ? String(values[index]) : ''),
                '',
            ),
        ),
    });
}

/** TypeScript code: ts`const date = new Date();` */
export const ts = part('typescript');

/** HTML code, an Angular template: html`<ngx-date-time #picker />` */
export const html = part('html');

/** SCSS code: scss`.custom-panel { color: white; }` */
export const scss = part('scss');

/**
 * The code of an example, highlighted. Its parts in different languages follow each other in one block.
 * highlight.js writes classes only, so the markup passes the sanitizer of Angular as it is.
 */
@Component({
    selector: 'app-code',
    styles: ':host { display: block; }',
    template: `
        <pre
            class="demo-code"
        >@for (part of highlighted(); track $index) {<code class="hljs" [innerHTML]="part"></code>}</pre>
    `,
})
export class Code {
    readonly code = input.required<CodePart | readonly CodePart[]>();

    protected readonly highlighted = computed(() => {
        const code = this.code();
        const parts: readonly CodePart[] = Array.isArray(code) ? code : [code as CodePart];
        return parts.map(({ language, code }) => hljs.highlight(code, { language }).value);
    });
}
