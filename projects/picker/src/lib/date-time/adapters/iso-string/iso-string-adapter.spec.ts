import { TestBed } from '@angular/core/testing';
import { createFields } from '../../../utils/date-fields';
import { NGX_DATE_TIME_LOCALE } from '../date-time-adapter';
import {
    IsoStringAdapter,
    NGX_ISO_STRING_ADAPTER_OPTIONS,
    NgxIsoStringAdapterOptions,
} from './iso-string-adapter';

describe('IsoStringAdapter', () => {
    function createAdapter(options?: NgxIsoStringAdapterOptions): IsoStringAdapter {
        TestBed.configureTestingModule({
            providers: [
                IsoStringAdapter,
                { provide: NGX_DATE_TIME_LOCALE, useValue: 'en-US' },
                ...(options
                    ? [{ provide: NGX_ISO_STRING_ADAPTER_OPTIONS, useValue: options }]
                    : []),
            ],
        });
        return TestBed.inject(IsoStringAdapter);
    }

    /** The offset of the local time zone at a date, as ISO 8601 writes it */
    function localOffset(date: Date): string {
        const minutes = -date.getTimezoneOffset();
        const pad = (value: number) => String(value).padStart(2, '0');
        return `${minutes < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(minutes) / 60))}:${pad(Math.abs(minutes) % 60)}`;
    }

    afterEach(() => {
        vi.useRealTimers();
    });

    describe('deserialize', () => {
        it('should take the strings of a backend as they are', () => {
            const adapter = createAdapter();
            for (const value of [
                '2026-12-09T09:36:33.9817231-05:00',
                '2026-12-09T14:36:33Z',
                '2026-12-09T09:36:33',
                '2026-12-09T09:36',
                '2026-12-09',
                '09:36:33.9823079',
                '09:36:33',
                '09:36',
            ]) {
                expect(adapter.deserialize(value)).toBe(value);
            }
        });

        it('should give null for anything else', () => {
            const adapter = createAdapter();
            for (const value of [
                '2026-02-31',
                '2026-13-01',
                '24:00:00',
                '09:60',
                '2026-12-09T09:36:33+24:00',
                '2026-12-09 09:36:33',
                '12/09/2026',
                '',
                new Date(2026, 11, 9),
                1765290993000,
                null,
                undefined,
            ]) {
                expect(adapter.deserialize(value)).toBeNull();
            }
        });
    });

    describe('in the time zone of the browser', () => {
        it('should show a moment on the local clock', () => {
            const adapter = createAdapter();
            const value = '2026-12-09T09:36:33.9817231-05:00';
            const date = new Date(value);
            expect(adapter.toFields(value)).toEqual(
                createFields(
                    date.getFullYear(),
                    date.getMonth(),
                    date.getDate(),
                    date.getHours(),
                    date.getMinutes(),
                    date.getSeconds(),
                ),
            );
            expect(adapter.toFields('2026-12-09T14:36:33Z')).toEqual(adapter.toFields(value));
        });

        it('should write a moment with the local offset of its date', () => {
            const adapter = createAdapter();
            const previous = '2026-12-09T09:36:33.9817231-05:00';
            const winter = adapter.fromFields(createFields(2026, 0, 15, 10, 30), previous);
            const summer = adapter.fromFields(createFields(2026, 6, 15, 10, 30), previous);

            expect(winter).toBe(`2026-01-15T10:30:00${localOffset(new Date(2026, 0, 15, 10, 30))}`);
            expect(summer).toBe(`2026-07-15T10:30:00${localOffset(new Date(2026, 6, 15, 10, 30))}`);
            expect(new Date(summer).getTime()).toBe(new Date(2026, 6, 15, 10, 30).getTime());
        });
    });

    describe('in a time zone', () => {
        it('should show a moment on its clock', () => {
            const adapter = createAdapter({ timeZone: 'Asia/Tokyo' });
            expect(adapter.toFields('2026-12-09T09:36:33.9817231-05:00')).toEqual(
                createFields(2026, 11, 9, 23, 36, 33),
            );
            expect(adapter.toFields('2026-12-09T14:36:33Z')).toEqual(
                createFields(2026, 11, 9, 23, 36, 33),
            );
        });

        it('should write a moment with the offset of its date on the clock', () => {
            const adapter = createAdapter({ timeZone: 'America/New_York' });
            const previous = '2026-12-09T09:36:33-05:00';
            expect(adapter.fromFields(createFields(2026, 11, 20, 18, 0), previous)).toBe(
                '2026-12-20T18:00:00-05:00',
            );
            expect(adapter.fromFields(createFields(2026, 6, 20, 18, 0), previous)).toBe(
                '2026-07-20T18:00:00-04:00',
            );
            // The offset of the string does not matter, only the moment
            expect(
                adapter.fromFields(createFields(2026, 6, 20, 18, 0), '2026-12-09T17:36:33+03:00'),
            ).toBe('2026-07-20T18:00:00-04:00');
        });

        it('should move a time that the clock skips forward by the skipped hour', () => {
            const adapter = createAdapter({ timeZone: 'America/New_York' });
            expect(adapter.fromFields(createFields(2026, 2, 8, 2, 30))).toBe(
                '2026-03-08T03:30:00-04:00',
            );
        });

        it('should keep the offset of the previous moment for a time that the clock shows twice', () => {
            const adapter = createAdapter({ timeZone: 'America/New_York' });
            const time = createFields(2026, 10, 1, 1, 30);
            expect(adapter.fromFields(time)).toBe('2026-11-01T01:30:00-04:00');
            expect(adapter.fromFields(time, '2026-11-01T01:30:00-04:00')).toBe(
                '2026-11-01T01:30:00-04:00',
            );
            expect(adapter.fromFields(time, '2026-11-01T01:30:00-05:00')).toBe(
                '2026-11-01T01:30:00-05:00',
            );
            expect(adapter.toFields('2026-11-01T01:30:00-05:00')).toEqual(time);
        });

        it('should write a moment in UTC when the offset of the clock has seconds', () => {
            // The clock of New York was 4:56:02 behind UTC before the time zones: an offset has no seconds in a string
            const adapter = createAdapter({ timeZone: 'America/New_York' });
            for (const time of [
                createFields(1850, 5, 15),
                createFields(1000, 0, 1),
                createFields(1850, 5, 15, 23, 59, 59),
            ]) {
                const value = adapter.fromFields(time);
                expect(adapter.toFields(value)).toEqual(time);
                expect(
                    adapter.toFields(adapter.fromFields(time, '2026-12-09T09:36:33-05:00')),
                ).toEqual(time);
            }
            expect(adapter.fromFields(createFields(1850, 5, 15))).toBe('1850-06-15T04:56:02Z');
            // An offset of whole minutes is written
            expect(adapter.fromFields(createFields(1900, 5, 15))).toBe('1900-06-15T00:00:00-05:00');
        });

        it('should keep a string in UTC in UTC', () => {
            const adapter = createAdapter({ timeZone: 'Asia/Tokyo' });
            expect(
                adapter.fromFields(createFields(2026, 11, 10, 8, 0), '2026-12-09T14:36:33Z'),
            ).toBe('2026-12-09T23:00:00Z');
        });
    });

    describe('the forms without a time zone', () => {
        it('should show them as they are, in any time zone', () => {
            const adapter = createAdapter({ timeZone: 'Asia/Tokyo' });
            expect(adapter.toFields('2026-12-09T09:36:33.9817231')).toEqual(
                createFields(2026, 11, 9, 9, 36, 33),
            );
            expect(adapter.toFields('2026-12-09')).toEqual(createFields(2026, 11, 9));
        });

        it('should show a time today on the clock', () => {
            vi.useFakeTimers({ toFake: ['Date'] });
            vi.setSystemTime(new Date('2026-12-09T20:00:00Z'));
            expect(createAdapter({ timeZone: 'Asia/Tokyo' }).toFields('09:36:33.9823079')).toEqual(
                createFields(2026, 11, 10, 9, 36, 33),
            );
        });

        it('should keep the form of the previous string', () => {
            const adapter = createAdapter();
            const fields = createFields(2026, 11, 20, 18, 5, 7);
            expect(adapter.fromFields(fields, '2026-12-09')).toBe('2026-12-20');
            expect(adapter.fromFields(fields, '09:36:33.9823079')).toBe('18:05:07');
            expect(adapter.fromFields(fields, '2026-12-09T09:36')).toBe('2026-12-20T18:05:07');
        });
    });

    describe('a new value', () => {
        it('should have the form of the kind of the options', () => {
            const fields = createFields(2026, 11, 20, 18, 5, 7);
            expect(createAdapter({ timeZone: 'America/New_York' }).fromFields(fields)).toBe(
                '2026-12-20T18:05:07-05:00',
            );
            TestBed.resetTestingModule();
            expect(createAdapter({ kind: 'date' }).fromFields(fields, null)).toBe('2026-12-20');
            TestBed.resetTestingModule();
            expect(createAdapter({ kind: 'time' }).fromFields(fields)).toBe('18:05:07');
        });

        it('should be the current moment, date or time on the clock', () => {
            vi.useFakeTimers({ toFake: ['Date'] });
            vi.setSystemTime(new Date('2026-12-09T20:00:00.250Z'));
            expect(createAdapter({ timeZone: 'Asia/Tokyo' }).now()).toBe(
                '2026-12-10T05:00:00+09:00',
            );
            TestBed.resetTestingModule();
            expect(createAdapter({ timeZone: 'Asia/Tokyo', kind: 'date' }).now()).toBe(
                '2026-12-10',
            );
            TestBed.resetTestingModule();
            expect(createAdapter({ timeZone: 'Asia/Tokyo', kind: 'time' }).now()).toBe('05:00:00');
        });
    });

    it('should format and parse like the native adapter', () => {
        const adapter = createAdapter();
        const format: Intl.DateTimeFormatOptions = {
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
        };
        expect(adapter.format(adapter.toFields('2026-12-09'), format)).toBe('12/9/2026');
        expect(adapter.parse('12/9/2026', format, createFields(2026, 0, 1))).toEqual(
            createFields(2026, 11, 9),
        );
    });

    it('should tell which string is not one of its forms', () => {
        expect(() => createAdapter().toFields('12/9/2026')).toThrow(/not an ISO 8601 string/);
    });
});
