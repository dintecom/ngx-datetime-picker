import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { dispatchMouseEvent, NGX_DATE_TIME_IMPORTS } from '../../../../test-helpers';
import { NgxDateTime } from '../../date-time';
import { NgxPickerType } from '../../date-time-base';
import { NGX_DATE_TIME_LOCALE } from '../date-time-adapter';
import { NgxNativeDateAdapter } from '../native-date/native-date-adapter-directive';
import { provideNgxNativeDateAdapter } from '../native-date/provide-native-date-adapter';
import { NgxUnixTimestampAdapter } from '../unix-timestamp/unix-timestamp-adapter-directive';
import { NGX_ISO_STRING_ADAPTER_OPTIONS, NgxIsoStringAdapterOptions } from './iso-string-adapter';
import { NgxIsoStringAdapter } from './iso-string-adapter-directive';
import { provideNgxIsoStringAdapter } from './provide-iso-string-adapter';

@Component({
    imports: [NGX_DATE_TIME_IMPORTS, ReactiveFormsModule, NgxIsoStringAdapter],
    template: `
        <input id="date" [ngxDateTime]="datePicker" [formControl]="date" />
        <ngx-date-time #datePicker />

        <div [ngxIsoStringAdapter]="options()">
            <input id="string" [ngxDateTime]="stringPicker" [formControl]="string" />
            <ngx-date-time #stringPicker />
        </div>

        <ngx-date-time-inline
            id="inline"
            ngxIsoStringAdapter=""
            pickerType="date"
            [formControl]="day"
        />
    `,
})
class MixedForm {
    readonly options = signal<NgxIsoStringAdapterOptions>({ timeZone: 'America/New_York' });
    readonly date = new FormControl<Date | null>(new Date(2026, 11, 9, 9, 36));
    readonly string = new FormControl<string | null>('2026-12-09T09:36:33.9817231-05:00');
    readonly day = new FormControl<string | null>('2026-12-09');
    readonly stringPicker = viewChild.required<NgxDateTime<string>>('stringPicker');
}

@Component({
    imports: [NGX_DATE_TIME_IMPORTS, ReactiveFormsModule, NgxIsoStringAdapter],
    template: `
        <div ngxIsoStringAdapter>
            <input [ngxDateTime]="picker" [formControl]="string" />
        </div>
        <ngx-date-time #picker />
    `,
})
class PickerOutside {
    readonly string = new FormControl<string | null>('2026-12-09');
}

@Component({
    imports: [
        NGX_DATE_TIME_IMPORTS,
        ReactiveFormsModule,
        NgxNativeDateAdapter,
        NgxUnixTimestampAdapter,
    ],
    template: `
        <ng-container ngxNativeDateAdapter>
            <input id="date" [ngxDateTime]="datePicker" [formControl]="date" />
            <ngx-date-time #datePicker pickerType="date" />
        </ng-container>
        <ng-container ngxUnixTimestampAdapter>
            <input id="timestamp" [ngxDateTime]="timestampPicker" [formControl]="timestamp" />
            <ngx-date-time #timestampPicker pickerType="date" />
        </ng-container>
    `,
})
class OtherAdapters {
    readonly date = new FormControl<Date | null>(new Date(2026, 11, 9));
    readonly timestamp = new FormControl<number | null>(new Date(2026, 11, 9).getTime());
}

@Component({
    imports: [NGX_DATE_TIME_IMPORTS, ReactiveFormsModule, NgxIsoStringAdapter],
    template: `
        <div [ngxIsoStringAdapter]="{ kind: kind() }">
            <input [ngxDateTime]="picker" [formControl]="control" [ngxDateTimeFilter]="filter" />
            <ngx-date-time
                #picker
                [pickerType]="pickerType()"
                (dateSelected)="selected.push($event)"
            />
        </div>
    `,
})
class KindPicker {
    readonly kind = signal<'dateTime' | 'date' | 'time'>('date');
    readonly pickerType = signal<NgxPickerType>('dateTime');
    readonly control = new FormControl<string | null>('2026-12-09T09:36:33');
    /** The dates that the filter got */
    readonly filtered: (string | null)[] = [];
    readonly filter = (date: string | null) => {
        this.filtered.push(date);
        return true;
    };
    readonly selected: string[] = [];
    readonly picker = viewChild.required<NgxDateTime<string>>('picker');
}

@Component({
    selector: 'app-tokyo-picker',
    imports: [NGX_DATE_TIME_IMPORTS, ReactiveFormsModule],
    providers: provideNgxIsoStringAdapter(undefined, { timeZone: 'Asia/Tokyo' }),
    template: `
        <input [ngxDateTime]="picker" [formControl]="string" />
        <ngx-date-time #picker />
    `,
})
class TokyoPicker {
    readonly string = new FormControl<string | null>('2026-12-09T09:36:33-05:00');
}

@Component({
    imports: [NgxIsoStringAdapter, TokyoPicker],
    template: `
        <div [ngxIsoStringAdapter]="{ timeZone: 'America/New_York' }">
            <app-tokyo-picker />
        </div>
    `,
})
class ProviderInsideTheDirective {}

@Component({
    imports: [NGX_DATE_TIME_IMPORTS, ReactiveFormsModule, NgxIsoStringAdapter],
    template: `
        <div ngxIsoStringAdapter="">
            <input [ngxDateTime]="picker" selectMode="range" [formControl]="control" />
            <ngx-date-time #picker />
        </div>
    `,
})
class RangePicker {
    readonly control = new FormControl<(string | null)[]>(['2026-12-09T09:00:00', null]);
    readonly picker = viewChild.required<NgxDateTime<string>>('picker');
}

describe('the kind of the new values of the adapter of the ISO 8601 strings', () => {
    let fixture: ComponentFixture<KindPicker>;
    let component: KindPicker;

    function create(
        kind: 'dateTime' | 'date' | 'time',
        pickerType: NgxPickerType,
        value: string | null,
    ): void {
        TestBed.configureTestingModule({
            providers: [
                provideNgxNativeDateAdapter(),
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
            ],
        });
        fixture = TestBed.createComponent(KindPicker);
        component = fixture.componentInstance;
        component.kind.set(kind);
        component.pickerType.set(pickerType);
        component.control.setValue(value);
        fixture.detectChanges();
    }

    async function open(): Promise<void> {
        component.picker().open();
        fixture.detectChanges();
        await fixture.whenStable();
    }

    async function click(selector: string, index = 0): Promise<void> {
        dispatchMouseEvent(document.querySelectorAll(selector)[index], 'click');
        fixture.detectChanges();
        await fixture.whenStable();
    }

    /** The hours and the minutes that the timer shows */
    function timer(): string {
        const boxes = document.querySelectorAll<HTMLInputElement>('.ngx-dt-timer-input');
        return `${boxes[0].value}:${boxes[1].value}`;
    }

    afterEach(() => vi.restoreAllMocks());

    it('should keep the time of a value with a time, when the new values are dates', async () => {
        create('date', 'dateTime', '2026-12-09T09:36:33');
        await open();
        expect(timer()).toBe('09:36');

        // The hour up
        await click('.ngx-dt-timer .ngx-dt-control-arrow-button');
        expect(timer()).toBe('10:36');

        await click('.ngx-dt-calendar-cell[aria-label="December 10, 2026"]');
        await click('.ngx-dt-container-control-button', 1);
        expect(component.control.value).toBe('2026-12-10T10:36:00');
    });

    it('should keep the date of a value with a date, when the new values are times', async () => {
        create('time', 'dateTime', '2026-12-09T09:36:33');
        // The bounds of the years of the format are not the ones of today
        expect(component.control.errors).toBeNull();

        await open();
        await click('.ngx-dt-calendar-control .ngx-dt-control-arrow-button', 1);
        expect(document.querySelector('.ngx-dt-control-period-button')?.textContent).toContain(
            'Jan 2027',
        );

        await click('.ngx-dt-calendar-control .ngx-dt-control-arrow-button', 0);
        await click('.ngx-dt-calendar-cell[aria-label="December 14, 2026"]');
        // The day that was clicked, a date of the form of the value: before, it was '00:00:00'
        expect(component.selected).toEqual(['2026-12-14T00:00:00']);
        expect(component.filtered.length).toBeGreaterThan(0);
        expect(
            component.filtered.every(
                date => date?.startsWith('2026-') || date?.startsWith('2027-'),
            ),
        ).toBe(true);
    });

    it('should give a new end of a range the form of the other end', async () => {
        TestBed.configureTestingModule({
            providers: [
                provideNgxNativeDateAdapter(),
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
            ],
        });
        const range = TestBed.createComponent(RangePicker);
        range.detectChanges();
        range.componentInstance.picker().open();
        range.detectChanges();
        await range.whenStable();

        dispatchMouseEvent(
            document.querySelector('.ngx-dt-calendar-cell[aria-label="December 11, 2026"]'),
            'click',
        );
        range.detectChanges();
        dispatchMouseEvent(
            document.querySelectorAll('.ngx-dt-container-control-button')[1],
            'click',
        );
        range.detectChanges();
        await range.whenStable();

        // A date and time without an offset, as the 'from': not a moment of the kind of the options
        const [from, to] = range.componentInstance.control.value!;
        expect(from).toBe('2026-12-09T09:00:00');
        expect(to).toMatch(/^2026-12-11T\d\d:\d\d:\d\d$/);
    });

    it('should make a new value of the kind in a picker without a value', async () => {
        create('date', 'date', null);
        await open();
        const today = new Date();
        const label = new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        }).format(today);
        const iso = [today.getFullYear(), today.getMonth() + 1, today.getDate()]
            .map((part, index) => String(part).padStart(index ? 2 : 4, '0'))
            .join('-');

        await click(`.ngx-dt-calendar-cell[aria-label="${label}"]`);
        expect(component.control.value).toBe(iso);
    });

    it('should warn in the development mode when a new value lacks the part that the picker shows', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

        create('date', 'dateTime', null);
        await fixture.whenStable();
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toContain('without the time');

        component.kind.set('time');
        component.pickerType.set('date');
        fixture.detectChanges();
        await fixture.whenStable();
        expect(warn).toHaveBeenCalledTimes(2);
        expect(warn.mock.calls[1][0]).toContain('without the date');

        component.kind.set('dateTime');
        component.pickerType.set('dateTime');
        fixture.detectChanges();
        await fixture.whenStable();
        component.kind.set('date');
        component.pickerType.set('date');
        fixture.detectChanges();
        await fixture.whenStable();
        expect(warn).toHaveBeenCalledTimes(2);
    });
});

describe('the adapter directives', () => {
    async function create<C>(
        component: new () => C,
        providers = provideNgxNativeDateAdapter(),
    ): Promise<ComponentFixture<C>> {
        TestBed.configureTestingModule({
            imports: [component],
            providers: [...providers, { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' }],
        });
        const fixture = TestBed.createComponent(component);
        fixture.detectChanges();
        await fixture.whenStable();
        return fixture;
    }

    function text(fixture: ComponentFixture<unknown>, selector: string): string {
        return (fixture.nativeElement.querySelector(selector) as HTMLInputElement).value;
    }

    it('should give the pickers of the element the strings, the ones outside keep their adapter', async () => {
        const fixture = await create(MixedForm);

        expect(text(fixture, '#string')).toBe('12/9/2026, 9:36 AM');
        expect(fixture.componentInstance.date.value).toBeInstanceOf(Date);

        fixture.componentInstance.stringPicker().open();
        fixture.detectChanges();
        await fixture.whenStable();
        const overlay = document.querySelector('.cdk-overlay-container')!;
        (overlay.querySelector('[aria-label="December 20, 2026"]') as HTMLElement).click();
        fixture.detectChanges();
        (
            Array.from(overlay.querySelectorAll('button')).find(
                b => b.textContent?.trim() === 'Set',
            ) as HTMLElement
        ).click();
        fixture.detectChanges();
        await fixture.whenStable();

        expect(fixture.componentInstance.string.value).toBe('2026-12-20T09:36:00-05:00');
    });

    it('should give an inline picker the strings with the directive on it', async () => {
        const fixture = await create(MixedForm);

        (
            fixture.nativeElement.querySelector(
                '#inline [aria-label="December 21, 2026"]',
            ) as HTMLElement
        ).click();
        fixture.detectChanges();
        await fixture.whenStable();

        expect(fixture.componentInstance.day.value).toBe('2026-12-21');
    });

    it('should show the moment on the clock of a time zone that changes', async () => {
        const fixture = await create(MixedForm);

        fixture.componentInstance.options.set({ timeZone: 'Asia/Tokyo' });
        fixture.detectChanges();
        await fixture.whenStable();

        expect(text(fixture, '#string')).toBe('12/9/2026, 11:36 PM');
        expect(fixture.componentInstance.string.value).toBe('2026-12-09T09:36:33.9817231-05:00');
    });

    it('should take the options that the input does not give from the place', async () => {
        TestBed.configureTestingModule({
            providers: [
                provideNgxNativeDateAdapter(),
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
                { provide: NGX_ISO_STRING_ADAPTER_OPTIONS, useValue: { timeZone: 'Asia/Tokyo' } },
            ],
        });
        const fixture = TestBed.createComponent(MixedForm);
        fixture.componentInstance.options.set({ timeZone: undefined, kind: 'dateTime' });
        fixture.detectChanges();
        await fixture.whenStable();

        expect(text(fixture, '#string')).toBe('12/9/2026, 11:36 PM');
    });

    it('should show the moment on the clock of the browser for a time zone of null or an empty string', async () => {
        TestBed.configureTestingModule({
            providers: [
                provideNgxNativeDateAdapter(),
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
                { provide: NGX_ISO_STRING_ADAPTER_OPTIONS, useValue: { timeZone: 'Asia/Tokyo' } },
            ],
        });
        const fixture = TestBed.createComponent(MixedForm);
        const browser = new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
            hour: 'numeric',
            minute: 'numeric',
        }).format(new Date('2026-12-09T09:36:33-05:00'));

        for (const timeZone of [null, '']) {
            fixture.componentInstance.options.set({ timeZone });
            fixture.detectChanges();
            await fixture.whenStable();
            expect(text(fixture, '#string')).toBe(browser);
        }
    });

    it('should keep the formats of the place of a native adapter', async () => {
        const fixture = await create(MixedForm, [
            provideNgxNativeDateAdapter({
                dateTimePickerInput: { year: 'numeric', month: 'long', day: 'numeric' },
            }),
        ]);

        expect(text(fixture, '#string')).toBe('December 9, 2026');
    });

    it('should tell that the input and its picker are not in the same element', async () => {
        await expect(create(PickerOutside)).rejects.toThrow(/different date adapters/);
    });

    it('should take the options of a provider inside the element over the ones of the directive', async () => {
        const fixture = await create(ProviderInsideTheDirective);

        expect(text(fixture, 'input')).toBe('12/9/2026, 11:36 PM');
    });

    it('should give the native and the Unix timestamp adapters as well', async () => {
        const fixture = await create(OtherAdapters, provideNgxIsoStringAdapter());

        expect(text(fixture, '#date')).toBe('12/9/2026');
        expect(text(fixture, '#timestamp')).toBe('12/9/2026');
    });
});
