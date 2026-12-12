import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NgxCalendarBody, NgxCalendarCell } from './calendar-body';

describe('NgxCalendarBody', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [NgxCalendarBody, StandardCalendarBody],
        }).compileComponents();
    });

    describe('standard NgxCalendarBody', () => {
        let fixture: ComponentFixture<StandardCalendarBody>;
        let testComponent: StandardCalendarBody;
        let calendarBodyNativeElement: Element;
        let rowEls: NodeListOf<Element>;
        let cellEls: NodeListOf<Element>;

        const refreshElementLists = () => {
            rowEls = calendarBodyNativeElement.querySelectorAll('tr');
            cellEls = calendarBodyNativeElement.querySelectorAll('.ngx-dt-calendar-cell');
        };

        beforeEach(() => {
            fixture = TestBed.createComponent(StandardCalendarBody);
            fixture.detectChanges();

            const calendarBodyDebugElement = fixture.debugElement.query(
                By.directive(NgxCalendarBody),
            );
            calendarBodyNativeElement = calendarBodyDebugElement.nativeElement;
            testComponent = fixture.componentInstance;

            refreshElementLists();
        });

        it('should create body', () => {
            expect(rowEls.length).toBe(2);
            expect(cellEls.length).toBe(14);
        });

        it('should give the cells the role of a grid cell', () => {
            expect(calendarBodyNativeElement.querySelectorAll('td[role="gridcell"]').length).toBe(
                14,
            );
        });

        it('should highlight today', () => {
            const todayCell = calendarBodyNativeElement.querySelector(
                '.ngx-dt-calendar-cell-today',
            );
            expect(todayCell).not.toBeNull();
            expect(todayCell!.innerHTML.trim()).toBe('3');
        });

        it('should highlight selected', () => {
            const selectedCell = calendarBodyNativeElement.querySelector(
                '.ngx-dt-calendar-cell-selected',
            );
            expect(selectedCell).not.toBeNull();
            expect(selectedCell!.innerHTML.trim()).toBe('4');
        });

        it('cell should be selected on click', () => {
            expect(testComponent.handleSelect).not.toHaveBeenCalled();
            const todayElement = calendarBodyNativeElement.querySelector(
                '.ngx-dt-calendar-cell-today',
            ) as HTMLElement;
            todayElement.click();
            fixture.detectChanges();

            expect(testComponent.handleSelect).toHaveBeenCalled();
        });

        it('should mark active date', () => {
            expect((cellEls[10] as HTMLElement).textContent.trim()).toBe('11');
            expect(cellEls[10].classList).toContain('ngx-dt-calendar-cell-active');
        });

        it('should have aria-current set for today', () => {
            const currentCells = calendarBodyNativeElement.querySelectorAll(
                '.ngx-dt-calendar-cell[aria-current]',
            );
            expect(currentCells.length).toBe(1);
            const todayCell = calendarBodyNativeElement.querySelector(
                '.ngx-dt-calendar-cell-today',
            );
            expect(currentCells[0].getAttribute('aria-current')).toBe('date');
            expect(currentCells[0].firstChild).toBe(todayCell);
        });

        it('should have aria-selected set on selected cells', () => {
            const calendarCells =
                calendarBodyNativeElement.querySelectorAll('.ngx-dt-calendar-cell');
            const selectedCells = calendarBodyNativeElement.querySelectorAll(
                '.ngx-dt-calendar-cell[aria-selected=true]',
            );
            const nonSelectedCells = calendarBodyNativeElement.querySelectorAll(
                '.ngx-dt-calendar-cell[aria-selected=false]',
            );
            expect(nonSelectedCells.length).toBe(calendarCells.length - selectedCells.length);
            const selectedCell = calendarBodyNativeElement.querySelector(
                '.ngx-dt-calendar-cell-selected',
            );
            expect(selectedCells[0].firstChild).toBe(selectedCell);
        });
    });
});

@Component({
    imports: [NgxCalendarBody],
    template: `
        <table
            ngx-date-time-calendar-body
            [rows]="rows()"
            [todayValue]="todayValue()"
            [selectedValues]="selectedValues()"
            selectMode="single"
            [activeCell]="activeCell()"
            (selectedValueChange)="handleSelect()"
        ></table>
    `,
})
class StandardCalendarBody {
    readonly rows = signal(
        [
            [1, 2, 3, 4, 5, 6, 7],
            [8, 9, 10, 11, 12, 13, 14],
        ].map(r => r.map(createCell)),
    );
    readonly todayValue = signal(3);
    readonly selectedValues = signal([4]);
    readonly activeCell = signal(10);
    readonly handleSelect = vi.fn();
}

function createCell(value: number) {
    return new NgxCalendarCell(value, `${value}`, `${value}-label`, true);
}
