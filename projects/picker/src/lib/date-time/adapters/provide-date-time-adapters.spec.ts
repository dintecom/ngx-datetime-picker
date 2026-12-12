import { TestBed } from '@angular/core/testing';
import { DateTimeAdapter } from './date-time-adapter';
import { NGX_DATE_TIME_FORMATS } from './date-time-format';
import { NGX_INTL_FORMATS } from './intl-format';
import { NativeDateAdapter } from './native-date/native-date-adapter';
import { provideNgxNativeDateAdapter } from './native-date/provide-native-date-adapter';
import { provideNgxUnixTimestampAdapter } from './unix-timestamp/provide-unix-timestamp-adapter';
import { UnixTimestampAdapter } from './unix-timestamp/unix-timestamp-adapter';

describe('adapter providers', () => {
    it('should provide the native adapter with its default formats', () => {
        TestBed.configureTestingModule({ providers: [provideNgxNativeDateAdapter()] });

        expect(TestBed.inject(DateTimeAdapter)).toBeInstanceOf(NativeDateAdapter);
        expect(TestBed.inject(NGX_DATE_TIME_FORMATS)).toEqual(NGX_INTL_FORMATS);
    });

    it('should change only the given formats of the native adapter', () => {
        const datePickerInput: Intl.DateTimeFormatOptions = {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        };
        TestBed.configureTestingModule({
            providers: [
                provideNgxNativeDateAdapter({ datePickerInput, monthYearLabel: undefined }),
            ],
        });

        const formats = TestBed.inject(NGX_DATE_TIME_FORMATS);
        expect(formats.datePickerInput).toBe(datePickerInput);
        // undefined keeps the default format
        expect(formats.monthYearLabel).toBe(NGX_INTL_FORMATS.monthYearLabel);
        expect(formats.dateTimePickerInput).toBe(NGX_INTL_FORMATS.dateTimePickerInput);
        // The default formats are not changed
        expect(NGX_INTL_FORMATS.datePickerInput).not.toBe(datePickerInput);
    });

    it('should change only the given formats of the Unix timestamp adapter', () => {
        const timePickerInput: Intl.DateTimeFormatOptions = {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        };
        TestBed.configureTestingModule({
            providers: [provideNgxUnixTimestampAdapter({ timePickerInput })],
        });

        expect(TestBed.inject(DateTimeAdapter)).toBeInstanceOf(UnixTimestampAdapter);
        const formats = TestBed.inject(NGX_DATE_TIME_FORMATS);
        expect(formats.timePickerInput).toBe(timePickerInput);
        expect(formats.datePickerInput).toBe(NGX_INTL_FORMATS.datePickerInput);
    });
});
