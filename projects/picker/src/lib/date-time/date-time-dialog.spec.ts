import { DEFAULT_DIALOG_CONFIG, DialogConfig } from '@angular/cdk/dialog';
import { BlockScrollStrategy, Overlay, ScrollStrategy } from '@angular/cdk/overlay';
import { Component, inject, Provider, signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
    dispatchKeyboardEvent,
    dispatchMouseEvent,
    mockAnimations,
    nextEmission,
} from '../../test-helpers';
import { provideNgxNativeDateAdapter } from './adapters/native-date/provide-native-date-adapter';
import { NgxDateTime } from './date-time';
import { NgxCalendarView, NgxPickerType } from './date-time-base';
import { NgxDateTimeInput } from './date-time-input';
import { provideNgxDateTime } from './options';

const TEMPLATE = `
    <input [ngxDateTime]="dt" [value]="date()">
    <ngx-date-time pickerMode="dialog"
                   [pickerType]="pickerType()"
                   [panelClass]="panelClass()"
                   [backdropClass]="backdropClass()"
                   [scrollStrategy]="scrollStrategy()"
                   [startView]="startView()"
                   (afterPickerOpen)="opened.set(opened() + 1)"
                   (beforePickerClose)="beforeClose.set(beforeClose() + 1)"
                   (afterPickerClosed)="closed.set(closed() + 1)" #dt />
`;
const IMPORTS = [NgxDateTimeInput, NgxDateTime];

@Component({
    template: TEMPLATE,
    imports: IMPORTS,
})
class DialogPicker {
    readonly date = signal(new Date(2020, 0, 1));
    readonly pickerType = signal<NgxPickerType>('dateTime');
    readonly panelClass = signal<string | string[]>([]);
    readonly backdropClass = signal<string | string[]>([]);
    readonly scrollStrategy = signal<ScrollStrategy | undefined>(undefined);
    readonly startView = signal<NgxCalendarView>(NgxCalendarView.MONTH);
    readonly opened = signal(0);
    readonly beforeClose = signal(0);
    readonly closed = signal(0);
    readonly overlay = inject(Overlay);
}

@Component({
    template: TEMPLATE,
    imports: IMPORTS,
    providers: [provideNgxDateTime({ multiYear: { yearRows: 2, yearsPerRow: 3 } })],
})
class PageOptionsDialogPicker extends DialogPicker {
    override readonly startView = signal<NgxCalendarView>(NgxCalendarView.MULTI_YEAR);
}

describe('NgxDateTime in the dialog mode', () => {
    function createComponent<C extends DialogPicker>(
        component: Type<C>,
        providers: Provider[] = [],
    ): ComponentFixture<C> {
        TestBed.configureTestingModule({
            imports: [component],
            providers: [provideNgxNativeDateAdapter(), ...providers],
        });
        const fixture = TestBed.createComponent(component);
        fixture.detectChanges();
        return fixture;
    }

    function getPicker(fixture: ComponentFixture<unknown>): NgxDateTime<Date> {
        return fixture.debugElement.query(By.directive(NgxDateTime)).injector.get(NgxDateTime);
    }

    async function open(fixture: ComponentFixture<unknown>): Promise<void> {
        getPicker(fixture).open();
        await fixture.whenStable();
    }

    async function pressEscape(fixture: ComponentFixture<unknown>): Promise<void> {
        dispatchKeyboardEvent(document.body, 'keydown', 'Escape');
        await fixture.whenStable();
    }

    function getPane(): HTMLElement | null {
        return document.querySelector('.cdk-overlay-pane.ngx-dt-dialog');
    }

    /** The scroll strategy the dialog of the picker is created with */
    function getScrollStrategy(fixture: ComponentFixture<unknown>): ScrollStrategy | undefined {
        return getPicker(fixture)['dialogRef']!.overlayRef.getConfig().scrollStrategy;
    }

    it('should open the picker in a CDK dialog', async () => {
        const fixture = createComponent(DialogPicker);
        expect(getPane()).toBeNull();

        await open(fixture);

        expect(
            getPane()!.querySelector('cdk-dialog-container ngx-date-time-container'),
        ).not.toBeNull();
        expect(getPicker(fixture).isOpen()).toBe(true);
        expect(fixture.componentInstance.opened()).toBe(1);

        getPicker(fixture).close();
        await fixture.whenStable();
    });

    it('should give the role, the label and the focus trap of the dialog to the CDK dialog', async () => {
        const fixture = createComponent(DialogPicker);

        await open(fixture);

        const dialog = getPane()!.querySelector('cdk-dialog-container')!;
        expect(dialog.getAttribute('role')).toBe('dialog');
        expect(dialog.getAttribute('aria-modal')).toBe('true');
        expect(dialog.getAttribute('aria-label')).toBe('Date and time picker');

        const container = dialog.querySelector('ngx-date-time-container')!;
        expect(container.hasAttribute('role')).toBe(false);
        expect(container.hasAttribute('aria-modal')).toBe(false);
        expect(container.hasAttribute('aria-label')).toBe(false);
        // The focus trap of the CDK dialog is the only one that is on
        expect(getPane()!.querySelectorAll('.cdk-focus-trap-anchor[tabindex]')).toHaveLength(2);
        expect(dialog.contains(document.activeElement)).toBe(true);

        getPicker(fixture).close();
        await fixture.whenStable();
    });

    it('should stay open when the selected day of a calendar is clicked again: it has the Set button', async () => {
        const fixture = createComponent(DialogPicker);
        fixture.componentInstance.pickerType.set('date');
        fixture.detectChanges();
        await open(fixture);

        dispatchMouseEvent(
            getPane()!.querySelector('.ngx-dt-calendar-cell[aria-label="January 1, 2020"]'),
            'click',
        );
        await fixture.whenStable();

        expect(getPane()).not.toBeNull();
        expect(getPicker(fixture).isOpen()).toBe(true);
        expect(fixture.componentInstance.beforeClose()).toBe(0);

        getPicker(fixture).close();
        await fixture.whenStable();
    });

    it('should close the dialog when the picker is closed', async () => {
        const fixture = createComponent(DialogPicker);
        await open(fixture);

        getPicker(fixture).close();
        fixture.detectChanges();
        await fixture.whenStable();

        expect(getPane()).toBeNull();
        expect(getPicker(fixture).isOpen()).toBe(false);
        expect(fixture.componentInstance.closed()).toBe(1);
    });

    it('should close the picker when the dialog is closed with ESCAPE', async () => {
        const fixture = createComponent(DialogPicker);
        await open(fixture);

        await pressEscape(fixture);

        expect(getPane()).toBeNull();
        expect(getPicker(fixture).isOpen()).toBe(false);
        expect(fixture.componentInstance.closed()).toBe(1);
    });

    it('should play the leave animation before the dialog closes with ESCAPE', async () => {
        TestBed.resetTestingModule();
        const animations = mockAnimations();
        TestBed.configureTestingModule({
            imports: [DialogPicker],
            providers: [provideNgxNativeDateAdapter()],
            animationsEnabled: true,
        });
        const fixture = TestBed.createComponent(DialogPicker);
        fixture.detectChanges();
        const picker = getPicker(fixture);
        const opened = nextEmission(picker.afterPickerOpen);
        picker.open();
        await fixture.whenStable();
        animations.finish();
        await opened;

        const closed = nextEmission(picker.afterPickerClosed);
        dispatchKeyboardEvent(document.body, 'keydown', 'Escape');

        // The dialog stays while the container fades out
        expect(getPane()).not.toBeNull();
        expect(fixture.componentInstance.beforeClose()).toBe(1);
        expect(fixture.componentInstance.closed()).toBe(0);

        animations.finish();
        await closed;

        expect(getPane()).toBeNull();
        expect(fixture.componentInstance.beforeClose()).toBe(1);
        expect(fixture.componentInstance.closed()).toBe(1);
    });

    it('should ask the closePredicate of the project before it closes on ESCAPE', async () => {
        let allow = false;
        const config: DialogConfig = {
            ...new DialogConfig(),
            closePredicate: () => allow,
        };
        const fixture = createComponent(DialogPicker, [
            { provide: DEFAULT_DIALOG_CONFIG, useValue: config },
        ]);
        await open(fixture);

        await pressEscape(fixture);
        expect(getPane()).not.toBeNull();
        expect(getPicker(fixture).isOpen()).toBe(true);

        allow = true;
        await pressEscape(fixture);
        expect(getPane()).toBeNull();
        expect(getPicker(fixture).isOpen()).toBe(false);
    });

    it('should close the picker when the backdrop is clicked', async () => {
        const fixture = createComponent(DialogPicker);
        await open(fixture);

        (document.querySelector('.cdk-overlay-backdrop') as HTMLElement).click();
        fixture.detectChanges();
        await fixture.whenStable();

        expect(getPane()).toBeNull();
        expect(getPicker(fixture).isOpen()).toBe(false);
    });

    it('should open again after it was closed', async () => {
        const fixture = createComponent(DialogPicker);
        await open(fixture);
        await pressEscape(fixture);

        await open(fixture);

        expect(getPane()).not.toBeNull();
        expect(fixture.componentInstance.opened()).toBe(2);

        getPicker(fixture).close();
        await fixture.whenStable();
    });

    it('should have the dark backdrop and the classes of the inputs', async () => {
        const fixture = createComponent(DialogPicker);
        fixture.componentInstance.panelClass.set('my-panel');
        fixture.componentInstance.backdropClass.set(['my-backdrop']);
        fixture.detectChanges();

        await open(fixture);

        expect(getPane()!.classList).toContain('my-panel');
        const backdrop = document.querySelector('.cdk-overlay-backdrop');
        expect(backdrop!.classList).toContain('cdk-overlay-dark-backdrop');
        expect(backdrop!.classList).toContain('my-backdrop');

        getPicker(fixture).close();
        await fixture.whenStable();
    });

    it('should take the scroll strategy of the dialogs, not the one of the popup', async () => {
        const fixture = createComponent(DialogPicker, [
            provideNgxDateTime({
                scrollStrategy: () => inject(Overlay).scrollStrategies.noop(),
            }),
        ]);

        await open(fixture);

        expect(getScrollStrategy(fixture)).toBeInstanceOf(BlockScrollStrategy);

        getPicker(fixture).close();
        await fixture.whenStable();
    });

    it('should take the scroll strategy of the input', async () => {
        const fixture = createComponent(DialogPicker);
        const strategy = fixture.componentInstance.overlay.scrollStrategies.noop();
        fixture.componentInstance.scrollStrategy.set(strategy);
        fixture.detectChanges();

        await open(fixture);

        expect(getScrollStrategy(fixture)).toBe(strategy);

        getPicker(fixture).close();
        await fixture.whenStable();
    });

    it('should follow the dialog config of the project', async () => {
        const config: DialogConfig = {
            ...new DialogConfig(),
            disableClose: true,
            panelClass: 'project-dialog',
            backdropClass: 'project-backdrop',
        };
        const fixture = createComponent(DialogPicker, [
            { provide: DEFAULT_DIALOG_CONFIG, useValue: config },
        ]);
        fixture.componentInstance.panelClass.set('my-panel');
        fixture.detectChanges();

        await open(fixture);

        const classes = getPane()!.classList;
        expect(classes).toContain('project-dialog');
        expect(classes).toContain('ngx-dt-dialog');
        expect(classes).toContain('my-panel');
        expect(document.querySelector('.cdk-overlay-backdrop')!.classList).toContain(
            'project-backdrop',
        );

        // disableClose of the project: ESCAPE does not close the dialog
        await pressEscape(fixture);
        expect(getPane()).not.toBeNull();
        expect(getPicker(fixture).isOpen()).toBe(true);

        getPicker(fixture).close();
        await fixture.whenStable();
        expect(getPane()).toBeNull();
    });

    it('should give the options of the page to the content of the dialog', async () => {
        const fixture = createComponent(PageOptionsDialogPicker);

        await open(fixture);

        const years = getPane()!.querySelectorAll(
            'ngx-date-time-multi-year-view .ngx-dt-calendar-cell',
        );
        expect(years.length).toBe(6);

        getPicker(fixture).close();
        await fixture.whenStable();
    });
});
