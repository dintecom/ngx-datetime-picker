import { Injectable } from '@angular/core';
import {
    addMonths,
    addYears,
    createFields,
    getDaysInMonth,
    NgxDateTimeFields,
} from '../../../utils/date-fields';
import { DateTimeCalendar, NgxCalendarDate } from '../date-time-calendar';

/** The Gregorian calendar, the one of NgxDateTimeFields: the default calendar of the pickers */
@Injectable({ providedIn: 'root' })
export class GregorianCalendar extends DateTimeCalendar {
    readonly id = 'gregory';

    toCalendarDate({ year, month, date }: NgxDateTimeFields): NgxCalendarDate {
        return { year, month, date };
    }

    fromCalendarDate({ year, month, date }: NgxCalendarDate): NgxDateTimeFields {
        return createFields(year, month, date);
    }

    getMonthsInYear(): number {
        return 12;
    }

    getDaysInMonth(year: number, month: number): number {
        return getDaysInMonth(year, month);
    }

    supportsWeekNumbers(): boolean {
        return true;
    }

    override addMonths(fields: NgxDateTimeFields, amount: number): NgxDateTimeFields {
        return addMonths(fields, amount);
    }

    override addYears(fields: NgxDateTimeFields, amount: number): NgxDateTimeFields {
        return addYears(fields, amount);
    }

    override startOfMonth({ year, month }: NgxDateTimeFields): NgxDateTimeFields {
        return createFields(year, month, 1);
    }
}
