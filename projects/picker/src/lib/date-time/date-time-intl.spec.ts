import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NGX_DATE_TIME_DEFAULT_LABELS, NgxDateTimeIntl } from './date-time-intl';

class FrenchIntl extends NgxDateTimeIntl {
    override readonly labels = signal({
        ...NGX_DATE_TIME_DEFAULT_LABELS,
        cancelBtnLabel: 'Annuler',
    });
}

describe('NgxDateTimeIntl', () => {
    it('should have the default labels', () => {
        expect(TestBed.inject(NgxDateTimeIntl).labels()).toEqual(NGX_DATE_TIME_DEFAULT_LABELS);
    });

    it('should take the labels of a subclass', () => {
        TestBed.configureTestingModule({
            providers: [{ provide: NgxDateTimeIntl, useClass: FrenchIntl }],
        });
        const labels = TestBed.inject(NgxDateTimeIntl).labels();

        expect(labels.cancelBtnLabel).toBe('Annuler');
        expect(labels.setBtnLabel).toBe('Set');
    });

    it('should not change the default labels when the labels change', () => {
        const intl = TestBed.inject(NgxDateTimeIntl);

        intl.labels.update(labels => ({ ...labels, cancelBtnLabel: 'Annuler' }));

        expect(intl.labels().cancelBtnLabel).toBe('Annuler');
        expect(NGX_DATE_TIME_DEFAULT_LABELS.cancelBtnLabel).toBe('Cancel');
    });
});
