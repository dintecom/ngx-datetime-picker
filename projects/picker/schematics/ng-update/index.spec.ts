import { logging } from '@angular-devkit/core';
import { HostTree } from '@angular-devkit/schematics';
import { beforeAll, describe, expect, it } from 'vitest';
import { migrateTree, removeOldStylesheet } from './index';
import { AngularCompiler, loadCompiler } from './migrate-template';

let ng: AngularCompiler;

beforeAll(async () => {
    ng = await loadCompiler();
});

function run(files: Record<string, string | Uint8Array>): { tree: HostTree; messages: string[] } {
    const tree = new HostTree();
    for (const [path, text] of Object.entries(files)) tree.create(path, text);
    const logger = new logging.Logger('test');
    const messages: string[] = [];
    logger.subscribe(entry => messages.push(entry.message));
    migrateTree(tree, logger, ng);
    return { tree, messages };
}

function migrate(path: string, text: string): string {
    return run({ [path]: text }).tree.readText(path);
}

describe('ng update to 22.4', () => {
    it('renames the imports of 22.3 and their usages', () => {
        const result = migrate(
            '/src/app/form.ts',
            `import { Component, viewChild } from '@angular/core';
import { OwlDateTime, OwlDateTimeInput, OwlDateTimeTrigger, OWL_DATE_TIME_FORMATS, provideOwlNativeDateTime } from '@dintecom/ngx-datetime-picker';
import type { OwlDateTimeFormats } from '@dintecom/ngx-datetime-picker';

@Component({
    imports: [OwlDateTime, OwlDateTimeInput, OwlDateTimeTrigger],
    providers: [provideOwlNativeDateTime({ fullPickerInput: { year: 'numeric' } })],
    template: \`
        <input [owlDateTime]="picker" [owlDateTimeTrigger]="picker" [owlDateTimeFilter]="filter" #input="owlDateTimeInput" />
        <owl-date-time #picker="owlDateTime" pickerType="calendar"></owl-date-time>
        @if (input.errors?.owlDateTimeParse) { <span class="owl-dt-error">!</span> }
    \`
})
export class Form {
    readonly picker = viewChild.required(OwlDateTime);
    readonly formats: Partial<OwlDateTimeFormats> = {};
    hasParseError(control: { hasError(key: string): boolean; errors: Record<string, unknown> }) {
        return control.hasError('owlDateTimeParse') || !!control.errors['owlDateTimeMin'] || !!control.errors.owlDateTimeMax;
    }
}
`,
        );
        expect(result).toContain(
            `import { NgxDateTime, NgxDateTimeInput, NgxDateTimeTrigger, NGX_DATE_TIME_FORMATS, provideNgxNativeDateAdapter } from '@dintecom/ngx-datetime-picker';`,
        );
        expect(result).toContain(
            `import type { NgxDateTimeFormats } from '@dintecom/ngx-datetime-picker';`,
        );
        expect(result).toContain('imports: [NgxDateTime, NgxDateTimeInput, NgxDateTimeTrigger]');
        expect(result).toContain(
            `providers: [provideNgxNativeDateAdapter({ dateTimePickerInput: { year: 'numeric' } })]`,
        );
        expect(result).toContain(
            '<input [ngxDateTime]="picker" [ngxDateTimeTrigger]="picker" [ngxDateTimeFilter]="filter" #input="ngxDateTimeInput" />',
        );
        expect(result).toContain(
            '<ngx-date-time #picker="ngxDateTime" pickerType="date"></ngx-date-time>',
        );
        expect(result).toContain(
            '@if (input.errors?.ngxDateTimeParse) { <span class="ngx-dt-error">!</span> }',
        );
        expect(result).toContain('viewChild.required(NgxDateTime)');
        expect(result).toContain('Partial<NgxDateTimeFormats>');
        expect(result).toContain(
            `control.hasError('ngxDateTimeParse') || !!control.errors['ngxDateTimeMin'] || !!control.errors.ngxDateTimeMax`,
        );
        expect(result).not.toMatch(/owl/i);
    });

    it('turns the modules of 22.2 into the standalone components and the providers', () => {
        const result = migrate(
            '/src/app/app.module.ts',
            `import { NgModule } from '@angular/core';
import { OwlDateTimeModule, OwlNativeDateTimeModule, OwlDateTimeComponent } from '@dintecom/ngx-datetime-picker';

@NgModule({
    declarations: [AppComponent],
    imports: [BrowserModule, OwlDateTimeModule, OwlNativeDateTimeModule],
    exports: [OwlDateTimeModule]
})
export class AppModule {
    picker?: OwlDateTimeComponent<Date>;
}
`,
        );
        expect(result).toBe(`import { NgModule } from '@angular/core';
import { NgxDateTime, NgxDateTimeTrigger, NgxDateTimeInput, NgxDateTimeInline, provideNgxNativeDateAdapter } from '@dintecom/ngx-datetime-picker';

@NgModule({
    declarations: [AppComponent],
    imports: [BrowserModule, NgxDateTime, NgxDateTimeTrigger, NgxDateTimeInput, NgxDateTimeInline],
    providers: [provideNgxNativeDateAdapter()],
    exports: [NgxDateTime, NgxDateTimeTrigger, NgxDateTimeInput, NgxDateTimeInline]
})
export class AppModule {
    picker?: NgxDateTime<Date>;
}
`);
    });

    it('adds the provider of an adapter module to the providers there are', () => {
        const result = migrate(
            '/src/app/picker.spec.ts',
            `import { OwlNativeDateTimeModule, OwlDateTimeModule } from '@dintecom/ngx-datetime-picker';
TestBed.configureTestingModule({ imports: [OwlNativeDateTimeModule, OwlDateTimeModule], providers: [provideZonelessChangeDetection()] });
`,
        );
        expect(result)
            .toBe(`import { provideNgxNativeDateAdapter, NgxDateTime, NgxDateTimeTrigger, NgxDateTimeInput, NgxDateTimeInline } from '@dintecom/ngx-datetime-picker';
TestBed.configureTestingModule({ imports: [NgxDateTime, NgxDateTimeTrigger, NgxDateTimeInput, NgxDateTimeInline], providers: [provideZonelessChangeDetection(), provideNgxNativeDateAdapter()] });
`);
    });

    it('takes the removed providers of 22.2 out and renames the others', () => {
        const result = migrate(
            '/src/main.ts',
            `import {
    provideOwlDateTime,
    provideOwlNativeDateTimeWithFormats,
    provideOwlDateTimeOptions,
    provideOwlDialog,
    owlDateTimeProviders
} from '@dintecom/ngx-datetime-picker';

bootstrapApplication(App, {
    providers: [
        provideOwlDateTime(),
        provideOwlNativeDateTimeWithFormats(FORMATS),
        provideOwlDateTimeOptions({ multiYear: { yearRows: 5 } }),
        provideOwlDialog(),
        ...owlDateTimeProviders()
    ]
});
`,
        );
        expect(result).toBe(`import {
    provideNgxNativeDateAdapter,
    provideNgxDateTime
} from '@dintecom/ngx-datetime-picker';

bootstrapApplication(App, {
    providers: [
        provideNgxNativeDateAdapter(FORMATS),
        provideNgxDateTime({ multiYear: { yearRows: 5 } })
    ]
});
`);
    });

    it('migrates importProvidersFrom', () => {
        expect(
            migrate(
                '/src/app/app.config.ts',
                `import { OwlDateTimeModule, OwlNativeDateTimeModule } from '@dintecom/ngx-datetime-picker';
export const config = { providers: [importProvidersFrom(OwlDateTimeModule, OwlNativeDateTimeModule)] };
export const other = { providers: [importProvidersFrom(OwlNativeDateTimeModule), importProvidersFrom(HttpClientModule, OwlDateTimeModule)] };
`,
            ),
        ).toBe(`import { provideNgxNativeDateAdapter } from '@dintecom/ngx-datetime-picker';
export const config = { providers: [provideNgxNativeDateAdapter()] };
export const other = { providers: [provideNgxNativeDateAdapter(), importProvidersFrom(HttpClientModule)] };
`);
    });

    it('keeps an alias and maps the options tokens of 22.2', () => {
        const result = migrate(
            '/src/app/options.ts',
            `import { OwlDateTime as Picker, OptionsTokens, NativeDateTimeAdapter } from '@dintecom/ngx-datetime-picker';
const options = inject(OptionsTokens.all);
const years = inject(OptionsTokens.multiYear);
let picker: Picker<Date>;
class MyAdapter extends NativeDateTimeAdapter {}
`,
        );
        expect(result).toContain(
            `import { NgxDateTime as Picker, NativeDateAdapter, NGX_DATE_TIME_OPTIONS } from '@dintecom/ngx-datetime-picker';`,
        );
        expect(result).toContain('const options = inject(NGX_DATE_TIME_OPTIONS);');
        expect(result).toContain(
            'inject(/* TODO(@dintecom/ngx-datetime-picker): the options of the multi-year view are in .multiYear of NGX_DATE_TIME_OPTIONS. */ NGX_DATE_TIME_OPTIONS)',
        );
        expect(result).toContain('let picker: Picker<Date>;');
        expect(result).toContain('class MyAdapter extends NativeDateAdapter {}');
    });

    it('leaves a TODO where it cannot change the code and reports it', () => {
        const { tree, messages } = run({
            '/src/app/modules.ts': `import { OwlDateTimeModule } from '@dintecom/ngx-datetime-picker';
export const PICKER_MODULE = OwlDateTimeModule;
`,
        });
        expect(tree.readText('/src/app/modules.ts'))
            .toBe(`import { OwlDateTimeModule } from '@dintecom/ngx-datetime-picker';
export const PICKER_MODULE = /* TODO(@dintecom/ngx-datetime-picker): OwlDateTimeModule is removed: import NgxDateTime, NgxDateTimeTrigger, NgxDateTimeInput, NgxDateTimeInline where they are used. */ OwlDateTimeModule;
`);
        expect(messages).toContain(
            '1 place(s) need a change by hand: search for "TODO(@dintecom/ngx-datetime-picker)".',
        );
    });

    it('migrates a template file: the elements, the outputs and the exportAs names of 22.2', () => {
        const result = migrate(
            '/src/app/calendar.html',
            `<div *ngIf="open"><owl-date-time-inline [(ngModel)]="value" [owlDateTimeFilter]="filter" /></div>
@for (day of days; track day) {
  <owl-date-time-month-view #month="owlYearView" (selectedChange)="pick($event)"></owl-date-time-month-view>
}
<owl-date-time-year-view #year="owlMonthView" (change)="pick($event)"></owl-date-time-year-view>
<owl-date-time-multi-year-view (change)="pick($event)" />
<table owl-date-time-calendar-body (select)="pick($event)"></table>
<button (change)="other()" (select)="other()">Other</button>
<ng-template #tpl><owl-hour-input /></ng-template>
`,
        );
        expect(result)
            .toBe(`<div *ngIf="open"><ngx-date-time-inline [(ngModel)]="value" [ngxDateTimeFilter]="filter" /></div>
@for (day of days; track day) {
  <ngx-date-time-month-view #month="ngxMonthView" (selectedChange)="pick($event)"></ngx-date-time-month-view>
}
<ngx-date-time-year-view #year="ngxYearView" (selectedChange)="pick($event)"></ngx-date-time-year-view>
<ngx-date-time-multi-year-view (selectedChange)="pick($event)" />
<table ngx-date-time-calendar-body (selectedValueChange)="pick($event)"></table>
<button (change)="other()" (select)="other()">Other</button>
<ng-template #tpl><ngx-hour-input /></ng-template>
`);
    });

    it('migrates the stylesheets and the selectors in the strings', () => {
        const { tree } = run({
            '/src/styles.scss': `.owl-dt-container { --owl-dt-dialog-width: 60vh; }
owl-date-time-inline .owl-dt-calendar-cell-selected, [owlDateTimeTrigger]:hover { color: red; }
.owl-carousel .owl-nav { display: none; }
`,
            '/src/app/picker.spec.ts': `const cell = fixture.nativeElement.querySelector('owl-date-time-container .owl-dt-calendar-cell');
const trigger = document.querySelector(\`[owlDateTimeTrigger]\`);
`,
        });
        expect(tree.readText('/src/styles.scss'))
            .toBe(`.ngx-dt-container { --ngx-dt-dialog-width: 60vh; }
ngx-date-time-inline .ngx-dt-calendar-cell-selected, [ngxDateTimeTrigger]:hover { color: red; }
.owl-carousel .owl-nav { display: none; }
`);
        expect(tree.readText('/src/app/picker.spec.ts'))
            .toBe(`const cell = fixture.nativeElement.querySelector('ngx-date-time-container .ngx-dt-calendar-cell');
const trigger = document.querySelector(\`[ngxDateTimeTrigger]\`);
`);
    });

    it('leaves the names of other libraries', () => {
        const files = {
            '/src/app/carousel.ts': `import { OwlOptions } from 'ngx-owl-carousel-o';
@Component({ template: '<owl-carousel-o [options]="options" owlCarousel class="owl-theme"></owl-carousel-o>' })
export class Carousel { options: OwlOptions = {}; }
`,
            '/src/app/carousel.html':
                '<owl-carousel-o><ng-template carouselSlide>Slide</ng-template></owl-carousel-o>\n',
            '/node_modules/@dintecom/ngx-datetime-picker/index.ts': `export { OwlDateTime } from './date-time';\n`,
        };
        const { tree } = run(files);
        for (const [path, text] of Object.entries(files)) expect(tree.readText(path)).toBe(text);
    });

    it('takes the imports of picker.min.css out of the stylesheets', () => {
        const { tree, messages } = run({
            '/src/styles.scss': [
                `@use 'bootstrap';`,
                `@use '@dintecom/ngx-datetime-picker/assets/style/picker.min.css';`,
                '.a { color: red; }',
                '',
            ].join('\n'),
            '/src/legacy.scss': `@import '~@dintecom/ngx-datetime-picker/assets/style/picker.min.css';\n`,
            '/src/other.css': `@import 'other/picker.min.css';\n`,
        });
        expect(tree.readText('/src/styles.scss')).toBe(`@use 'bootstrap';\n.a { color: red; }\n`);
        expect(tree.readText('/src/legacy.scss')).toBe('');
        expect(tree.readText('/src/other.css')).toBe(`@import 'other/picker.min.css';\n`);
        expect(messages).toContain(
            '2 import(s) of picker.min.css taken out: the components bring their styles.',
        );
    });

    describe('in angular.json', () => {
        const OLD = 'node_modules/@dintecom/ngx-datetime-picker/assets/style/picker.min.css';

        async function removeIn(
            workspace: unknown,
        ): Promise<{ tree: HostTree; messages: string[] }> {
            const tree = new HostTree();
            if (workspace) tree.create('/angular.json', JSON.stringify(workspace, null, 2));
            const logger = new logging.Logger('test');
            const messages: string[] = [];
            logger.subscribe(entry => messages.push(entry.message));
            await removeOldStylesheet(tree, logger);
            return { tree, messages };
        }

        it('takes picker.min.css out of the styles of the targets', async () => {
            const { tree, messages } = await removeIn({
                version: 1,
                projects: {
                    app: {
                        root: '',
                        projectType: 'application',
                        architect: {
                            build: {
                                builder: '@angular/build:application',
                                options: { styles: ['src/styles.scss', OLD] },
                                configurations: {
                                    production: {
                                        styles: [{ input: OLD, inject: true }, 'src/prod.scss'],
                                    },
                                },
                            },
                            test: {
                                builder: '@angular/build:unit-test',
                                options: { styles: ['src/styles.scss'] },
                            },
                        },
                    },
                },
            });
            const architect = JSON.parse(tree.readText('/angular.json')).projects.app.architect;
            expect(architect.build.options.styles).toEqual(['src/styles.scss']);
            expect(architect.build.configurations.production.styles).toEqual(['src/prod.scss']);
            expect(architect.test.options.styles).toEqual(['src/styles.scss']);
            expect(messages).toEqual([
                'picker.min.css taken out of the styles of angular.json: the components bring their styles.',
            ]);
        });

        it('leaves a project without angular.json alone', async () => {
            const { tree, messages } = await removeIn(null);
            expect(tree.exists('/angular.json')).toBe(false);
            expect(messages).toEqual([]);
        });
    });

    it('keeps the byte order mark of a file', () => {
        const bom = [0xef, 0xbb, 0xbf];
        const encode = (text: string): Uint8Array => new TextEncoder().encode(text);
        const { tree } = run({
            '/src/app/form.html': new Uint8Array([...bom, ...encode('<owl-date-time #picker />')]),
            '/src/app/plain.html': '<owl-date-time #picker />',
        });
        expect([...tree.read('/src/app/form.html')!]).toEqual([
            ...bom,
            ...encode('<ngx-date-time #picker />'),
        ]);
        expect(tree.readText('/src/app/plain.html')).toBe('<ngx-date-time #picker />');
    });

    it('takes the removed strictFormat out of the templates and the options', () => {
        const result = migrate(
            '/src/app/form.ts',
            `import { provideOwlDateTime, provideOwlNativeDateTime } from '@dintecom/ngx-datetime-picker';
@Component({
    providers: [provideOwlNativeDateTime(), provideOwlDateTime({ strictFormat: true, stepMinute: 5 })],
    viewProviders: [provideOwlDateTime({ strictFormat: true, })],
    template: \`<input [owlDateTime]="picker" strictFormat [min]="min" /><input [strictFormat]="strict" name="other" />\`
})
export class Form {
    readonly options = provideOwlDateTime();
}
`,
        );
        expect(result).toContain(
            'providers: [provideNgxNativeDateAdapter(), provideNgxDateTime({ stepMinute: 5 })]',
        );
        expect(result).toContain('viewProviders: []');
        expect(result).toContain(
            '<input [ngxDateTime]="picker" [min]="min" /><input [strictFormat]="strict" name="other" />',
        );
        expect(result).toContain(
            'readonly options = /* TODO(@dintecom/ngx-datetime-picker): provideOwlDateTime() without options is removed, ' +
                'the picker needs a date adapter only. */ provideNgxDateTime();',
        );
    });

    it('renames the types, the multi-year view, multiyearOnly, pickerClosing and the animation variables of 22.3', () => {
        const { tree } = run({
            '/src/app/picker.ts': `import { DateView, OwlDateTime, SelectMode } from '@dintecom/ngx-datetime-picker';
import type { DateViewType, PickerType, CalendarCell } from '@dintecom/ngx-datetime-picker';

@Component({
    imports: [OwlDateTime],
    template: \`<owl-date-time startView="multi-years" multiyearOnly (pickerClosing)="closing()" />
        <owl-date-time-inline [startView]="'multi-years'" [multiyearOnly]="years" />
        <other-picker multiyearOnly startView="multi-years" />\`
})
export class Picker {
    readonly views: DateViewType[] = [DateView.MONTH, DateView.MULTI_YEARS, 'multi-years'];
    readonly mode: SelectMode = 'single';
    readonly type: PickerType = 'both';
    readonly cells: CalendarCell[] = [];
}
`,
            '/src/styles.css': `.ngx-dt-container, .owl-dt-container { --container-enter-animation-duration: 0; }
.mat-dialog { --mat-dialog-container-enter-animation-duration: 1s; }
`,
        });
        const picker = tree.readText('/src/app/picker.ts');
        expect(picker).toContain(
            `import { NgxCalendarView, NgxDateTime, NgxSelectMode } from '@dintecom/ngx-datetime-picker';`,
        );
        expect(picker).toContain(
            `import type { NgxPickerType, NgxCalendarCell } from '@dintecom/ngx-datetime-picker';`,
        );
        expect(picker).toContain(
            '<ngx-date-time startView="multi-year" multiYearOnly (beforePickerClose)="closing()" />',
        );
        expect(picker).toContain(
            `<ngx-date-time-inline [startView]="'multi-year'" [multiYearOnly]="years" />`,
        );
        expect(picker).toContain('<other-picker multiyearOnly startView="multi-years" />');
        expect(picker).toContain(
            `readonly views: NgxCalendarView[] = [NgxCalendarView.MONTH, NgxCalendarView.MULTI_YEAR, 'multi-year'];`,
        );
        expect(picker).toContain('readonly mode: NgxSelectMode');
        expect(picker).toContain('readonly cells: NgxCalendarCell[]');
        expect(tree.readText('/src/styles.css'))
            .toBe(`.ngx-dt-container, .ngx-dt-container { --ngx-dt-enter-animation-duration: 0; }
.mat-dialog { --mat-dialog-container-enter-animation-duration: 1s; }
`);
    });

    it('renames the values of pickerType and the format fullPickerInput', () => {
        const { tree } = run({
            '/src/app/picker.ts': `import { OwlDateTime, PickerType, provideOwlNativeDateTime } from '@dintecom/ngx-datetime-picker';

@Component({
    imports: [OwlDateTime],
    providers: [provideOwlNativeDateTime({ fullPickerInput: { year: 'numeric', hour: 'numeric' } })],
    template: \`<owl-date-time pickerType="calendar" />
        <owl-date-time-inline [pickerType]="wide ? 'both' : 'timer'" />
        <other-picker pickerType="calendar" />\`
})
export class Picker {
    readonly type: PickerType = 'calendar';
    readonly mode = signal<PickerType>('timer');
    readonly options = { pickerType: 'both' };
    readonly label = 'calendar';
    showsTimer(picker: OwlDateTime<Date>) {
        return picker.pickerType() !== 'calendar';
    }
    describe(type: PickerType) {
        switch (type) {
            case 'both':
                return 1;
        }
        switch (this.pickerType()) {
            case 'timer':
                return 2;
        }
        return 0;
    }
}
`,
        });
        const picker = tree.readText('/src/app/picker.ts');
        expect(picker).toContain(
            `provideNgxNativeDateAdapter({ dateTimePickerInput: { year: 'numeric', hour: 'numeric' } })`,
        );
        expect(picker).toContain('<ngx-date-time pickerType="date" />');
        expect(picker).toContain(
            `<ngx-date-time-inline [pickerType]="wide ? 'dateTime' : 'time'" />`,
        );
        expect(picker).toContain('<other-picker pickerType="calendar" />');
        expect(picker).toContain(`readonly type: NgxPickerType = 'date';`);
        expect(picker).toContain(`readonly mode = signal<NgxPickerType>('time');`);
        expect(picker).toContain(`readonly options = { pickerType: 'dateTime' };`);
        expect(picker).toContain(`readonly label = 'calendar';`);
        expect(picker).toContain(`return picker.pickerType() !== 'date';`);
        // A switch on a value of the type is not recognized, a switch on pickerType() is
        expect(picker).toContain(`case 'both':`);
        expect(picker).toContain(`case 'time':`);
    });

    it('reads the code only: a binary file is skipped', () => {
        const { tree } = run({
            '/public/favicon.png': new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0xff, 0xfe]),
            '/src/app/app.html': '<owl-date-time #picker />\n',
        });
        expect(tree.readText('/src/app/app.html')).toBe('<ngx-date-time #picker />\n');
    });

    it('keeps the line endings of a file and adds no value to an import type', () => {
        const result = migrate(
            '/src/app/app.module.ts',
            [
                `import type { OwlDateTimeFormats } from '@dintecom/ngx-datetime-picker';`,
                `import {`,
                `    OwlDateTimeModule,`,
                `    OwlNativeDateTimeModule`,
                `} from '@dintecom/ngx-datetime-picker';`,
                `@NgModule({`,
                `    imports: [OwlDateTimeModule, OwlNativeDateTimeModule]`,
                `})`,
                `export class AppModule {}`,
                '',
            ].join('\r\n'),
        );
        expect(result).toBe(
            [
                `import type { NgxDateTimeFormats } from '@dintecom/ngx-datetime-picker';`,
                `import {`,
                `    NgxDateTime,`,
                `    NgxDateTimeTrigger,`,
                `    NgxDateTimeInput,`,
                `    NgxDateTimeInline,`,
                `    provideNgxNativeDateAdapter`,
                `} from '@dintecom/ngx-datetime-picker';`,
                `@NgModule({`,
                `    imports: [NgxDateTime, NgxDateTimeTrigger, NgxDateTimeInput, NgxDateTimeInline],`,
                `    providers: [provideNgxNativeDateAdapter()]`,
                `})`,
                `export class AppModule {}`,
                '',
            ].join('\r\n'),
        );
    });

    it('changes nothing on a second run', () => {
        const first = run({
            '/src/app/app.ts': `import { OwlDateTime } from '@dintecom/ngx-datetime-picker';
@Component({ imports: [OwlDateTime], template: '<owl-date-time #p="owlDateTime" />' })
export class App {}
`,
        });
        const migrated = first.tree.readText('/src/app/app.ts');
        expect(migrated).toContain(`template: '<ngx-date-time #p="ngxDateTime" />'`);
        const second = run({ '/src/app/app.ts': migrated });
        expect(second.tree.readText('/src/app/app.ts')).toBe(migrated);
        expect(second.messages[0]).toBe(
            '@dintecom/ngx-datetime-picker: 0 file(s) migrated to the Ngx names.',
        );
    });
});
