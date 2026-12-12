import { Component, Directive, Injectable, signal, Type, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NGX_DATE_TIME_IMPORTS } from '../../../test-helpers';
import { createFields, NgxDateTimeFields } from '../../utils/date-fields';
import { NgxDateTime } from '../date-time';
import { DateTimeAdapter, NGX_DATE_TIME_LOCALE } from './date-time-adapter';
import { NgxDateTimeFormats } from './date-time-format';
import { NgxFormats } from './formats-directive';
import { NgxIsoStringAdapter } from './iso-string/iso-string-adapter-directive';
import { NativeDateAdapter } from './native-date/native-date-adapter';
import { provideNgxNativeDateAdapter } from './native-date/provide-native-date-adapter';
import { provideNgxAdapter } from './provide-adapter';

/** An adapter of an application with formats of its own: the dates are ISO 8601 days, a format is a separator */
@Injectable()
class DayAdapter extends DateTimeAdapter<string> {
    toFields(date: string): NgxDateTimeFields {
        const [year, month, day] = date.split('-').map(Number);
        return createFields(year, month - 1, day);
    }
    fromFields(fields: NgxDateTimeFields): string {
        const pad = (value: number) => String(value).padStart(2, '0');
        return `${fields.year}-${pad(fields.month + 1)}-${pad(fields.date)}`;
    }
    now(): string {
        return '2026-12-10';
    }
    deserialize(value: unknown): string | null {
        return typeof value === 'string' ? value : null;
    }
    format(date: NgxDateTimeFields, separator: string): string {
        return [date.date, date.month + 1, date.year].join(separator);
    }
    parse(): NgxDateTimeFields | null {
        return null;
    }
    getYearRange(): [number, number] | null {
        return null;
    }
    getYearName(year: number): string {
        return String(year);
    }
    getMonthNames(): string[] {
        return Array.from({ length: 12 }, (_, month) => String(month + 1));
    }
    getDayOfWeekNames(): string[] {
        return ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    }
    getDateNames(): string[] {
        return Array.from({ length: 31 }, (_, day) => String(day + 1));
    }
}

const DAY_FORMATS: NgxDateTimeFormats<string> = {
    dateTimePickerInput: ' ',
    datePickerInput: '.',
    timePickerInput: ':',
    monthYearLabel: '/',
    dateA11yLabel: '.',
    monthYearA11yLabel: '/',
};

@Directive({ selector: '[appDayAdapter]', providers: provideNgxAdapter(DayAdapter, DAY_FORMATS) })
class DayAdapterDirective {}

/** An adapter of an application that writes the texts with Intl */
@Injectable()
class LocalDateAdapter extends NativeDateAdapter {}

@Directive({ selector: '[appLocalDateAdapter]', providers: provideNgxAdapter(LocalDateAdapter) })
class LocalDateAdapterDirective {}

const CUSTOM_ADAPTERS = `
    <div appDayAdapter [ngxFormats]="{ datePickerInput: '/' }">
        <input id="day" [ngxDateTime]="dayPicker" [formControl]="day" />
        <ngx-date-time #dayPicker pickerType="date" />
    </div>
    <div appDayAdapter>
        <input id="default-day" [ngxDateTime]="defaultDayPicker" [formControl]="day" />
        <ngx-date-time #defaultDayPicker pickerType="date" />
    </div>
    <div appLocalDateAdapter [ngxFormats]="formats">
        <input id="date" [ngxDateTime]="datePicker" [formControl]="date" />
        <ngx-date-time #datePicker pickerType="date" />
    </div>
`;

@Component({
    imports: [
        NGX_DATE_TIME_IMPORTS,
        ReactiveFormsModule,
        NgxFormats,
        DayAdapterDirective,
        LocalDateAdapterDirective,
    ],
    template: CUSTOM_ADAPTERS,
})
class FormatsBeforeCustomAdapters {
    readonly formats = LONG_DATE;
    readonly day = new FormControl<string | null>('2026-12-09');
    readonly date = new FormControl<Date | null>(new Date(2026, 11, 9));
}

@Component({
    imports: [
        NGX_DATE_TIME_IMPORTS,
        ReactiveFormsModule,
        DayAdapterDirective,
        LocalDateAdapterDirective,
        NgxFormats,
    ],
    template: CUSTOM_ADAPTERS,
})
class CustomAdaptersBeforeFormats extends FormatsBeforeCustomAdapters {}

const LONG_DATE: Partial<NgxDateTimeFormats> = {
    datePickerInput: { year: 'numeric', month: 'long', day: 'numeric' },
    monthYearLabel: { year: 'numeric', month: 'long' },
};

@Component({
    imports: [NGX_DATE_TIME_IMPORTS, ReactiveFormsModule, NgxFormats],
    template: `
        <input id="default" [ngxDateTime]="defaultPicker" [formControl]="date" />
        <ngx-date-time #defaultPicker pickerType="date" />

        <div [ngxFormats]="formats()">
            <input id="changed" [ngxDateTime]="picker" [formControl]="date" />
            <ngx-date-time #picker pickerType="date" />
        </div>
    `,
})
class FormatsOnly {
    readonly formats = signal<Partial<NgxDateTimeFormats>>(LONG_DATE);
    readonly date = new FormControl<Date | null>(new Date(2026, 11, 9));
    readonly picker = viewChild.required<NgxDateTime<Date>>('picker');
}

const SAME_ELEMENT = `
    <div ngxIsoStringAdapter [ngxFormats]="formats">
        <input [ngxDateTime]="picker" [formControl]="day" />
        <ngx-date-time #picker pickerType="date" />
    </div>
`;

@Component({
    imports: [NGX_DATE_TIME_IMPORTS, ReactiveFormsModule, NgxFormats, NgxIsoStringAdapter],
    template: SAME_ELEMENT,
})
class FormatsBeforeAdapter {
    readonly formats = LONG_DATE;
    readonly day = new FormControl<string | null>('2026-12-09');
}

@Component({
    imports: [NGX_DATE_TIME_IMPORTS, ReactiveFormsModule, NgxIsoStringAdapter, NgxFormats],
    template: SAME_ELEMENT,
})
class AdapterBeforeFormats {
    readonly formats = LONG_DATE;
    readonly day = new FormControl<string | null>('2026-12-09');
}

@Component({
    imports: [NGX_DATE_TIME_IMPORTS, ReactiveFormsModule, NgxFormats, NgxIsoStringAdapter],
    template: `
        <div [ngxFormats]="formats">
            <div ngxIsoStringAdapter>
                <input [ngxDateTime]="picker" [formControl]="day" />
                <ngx-date-time #picker pickerType="date" />
            </div>
        </div>
    `,
})
class AdapterInsideFormats {
    readonly formats = LONG_DATE;
    readonly day = new FormControl<string | null>('2026-12-09');
}

describe('NgxFormats', () => {
    async function create<C>(component: Type<C>): Promise<ComponentFixture<C>> {
        TestBed.configureTestingModule({
            imports: [component],
            providers: [
                provideNgxNativeDateAdapter(),
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
            ],
        });
        const fixture = TestBed.createComponent(component);
        fixture.detectChanges();
        await fixture.whenStable();
        return fixture;
    }

    function text(fixture: ComponentFixture<unknown>, selector = 'input'): string {
        return (fixture.nativeElement.querySelector(selector) as HTMLInputElement).value;
    }

    it('should change the formats of the pickers of the element and keep the adapter', async () => {
        const fixture = await create(FormatsOnly);

        expect(text(fixture, '#changed')).toBe('December 9, 2026');
        expect(text(fixture, '#default')).toBe('12/9/2026');
        expect(fixture.componentInstance.date.value).toBeInstanceOf(Date);
    });

    it('should give the formats to the popup', async () => {
        const fixture = await create(FormatsOnly);

        fixture.componentInstance.picker().open();
        fixture.detectChanges();
        await fixture.whenStable();

        expect(
            document.querySelector('.cdk-overlay-container .ngx-dt-control-period-button')!
                .textContent,
        ).toContain('December 2026');
    });

    it('should follow the formats that change', async () => {
        const fixture = await create(FormatsOnly);

        fixture.componentInstance.formats.set({
            datePickerInput: { year: 'numeric', month: 'short', day: 'numeric' },
        });
        fixture.detectChanges();
        await fixture.whenStable();

        expect(text(fixture, '#changed')).toBe('Dec 9, 2026');
    });

    it('should change the formats of an adapter directive on the same element, in any order', async () => {
        expect(text(await create(FormatsBeforeAdapter))).toBe('December 9, 2026');
        TestBed.resetTestingModule();
        expect(text(await create(AdapterBeforeFormats))).toBe('December 9, 2026');
    });

    it('should change the formats of an adapter directive of an application on the same element, in any order', async () => {
        for (const component of [FormatsBeforeCustomAdapters, CustomAdaptersBeforeFormats]) {
            const fixture = await create(component);
            // Its own formats, not the ones of Intl of the place
            expect(text(fixture, '#default-day')).toBe('9.12.2026');
            expect(text(fixture, '#day')).toBe('9/12/2026');
            // An adapter that writes the texts with Intl keeps the formats of the place
            expect(text(fixture, '#date')).toBe('December 9, 2026');
            TestBed.resetTestingModule();
        }
    });

    it('should ask for the formats of an adapter that does not write the texts with Intl', () => {
        expect(() => provideNgxAdapter(DayAdapter)).toThrow(/Give the formats of \w*DayAdapter/);
    });

    it('should give its formats to an adapter directive inside', async () => {
        expect(text(await create(AdapterInsideFormats))).toBe('December 9, 2026');
    });
});
