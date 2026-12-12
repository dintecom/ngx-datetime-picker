import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Code, CodePart, html, scss, ts } from './code';

@Component({
    imports: [Code],
    template: `
        <app-code [code]="code" />
    `,
})
class Example {
    readonly code: CodePart[] = [
        html`
            <ngx-date-time #picker />
        `,
        ts`readonly date = new FormControl<Date | null>(null);`,
        scss`.custom-panel { color: white; }`,
    ];
}

describe('Code', () => {
    it('should highlight each part in its language, in one block', async () => {
        const fixture = TestBed.createComponent(Example);
        fixture.detectChanges();
        await fixture.whenStable();

        const block: HTMLElement = fixture.nativeElement.querySelector('pre.demo-code');
        const parts = block.querySelectorAll('code.hljs');
        expect(parts.length).toBe(3);
        expect(parts[0].querySelector('.hljs-name')?.textContent).toBe('ngx-date-time');
        expect(parts[1].querySelector('.hljs-keyword')?.textContent).toBe('readonly');
        expect(parts[2].querySelector('.hljs-selector-class')?.textContent).toBe('.custom-panel');
        expect(block.textContent).toBe(
            '<ngx-date-time #picker />readonly date = new FormControl<Date | null>(null);.custom-panel { color: white; }',
        );
    });

    it('should take one part', async () => {
        TestBed.overrideTemplate(Example, `<app-code [code]="code[1]" />`);
        const fixture = TestBed.createComponent(Example);
        fixture.detectChanges();
        await fixture.whenStable();

        expect(fixture.nativeElement.querySelectorAll('code.hljs').length).toBe(1);
    });

    it('should take away the empty lines around a part and the indentation of its lines in common', () => {
        const part = html`
            <div>
                <ngx-date-time #picker />
            </div>
        `;

        expect(part.code).toBe('<div>\n    <ngx-date-time #picker />\n</div>');
        expect(ts`const a = 1;\n    const b = 2;`.code).toBe('const a = 1;\n    const b = 2;');
    });
});
