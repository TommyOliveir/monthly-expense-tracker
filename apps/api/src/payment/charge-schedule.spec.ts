import { ChargeKind, Prisma } from '@prisma/client';
import { toCalendarDate } from '@/common/dates/calendar-date';
import {
  buildLeaseCharges,
  buildStayCharge,
  countRentMonths,
} from './charge-schedule';

const lease = {
  id: 'lease-1',
  userId: 'user-1',
  startDate: toCalendarDate('2027-01-15'),
  endDate: toCalendarDate('2028-01-14'),
  endedOn: null,
  monthlyRent: new Prisma.Decimal('18000.00'),
  dueDay: 5,
  advanceMonths: 1,
  depositAmount: new Prisma.Decimal('36000.00'),
};

function describeCharges(charges: ReturnType<typeof buildLeaseCharges>) {
  return charges.map(
    (charge) =>
      `${charge.kind} ${charge.periodYear}-${charge.periodMonth} due ${charge.dueDate.toISOString().slice(0, 10)}`,
  );
}

describe('countRentMonths', () => {
  it('should count a 12-month lease as 12 months', () => {
    expect(
      countRentMonths(
        toCalendarDate('2027-01-15'),
        toCalendarDate('2028-01-14'),
      ),
    ).toBe(12);
  });

  it('should count a started month as a whole one', () => {
    expect(
      countRentMonths(
        toCalendarDate('2027-01-15'),
        toCalendarDate('2027-03-31'),
      ),
    ).toBe(3);
  });

  it('should keep going while the lease is open-ended', () => {
    expect(countRentMonths(toCalendarDate('2027-01-15'), null)).toBeNull();
  });
});

describe('buildLeaseCharges', () => {
  it('should bill the deposit and the advance on the start date', () => {
    const charges = buildLeaseCharges(lease, toCalendarDate('2027-03-31'));

    expect(describeCharges(charges)).toEqual([
      'DEPOSIT 2027-1 due 2027-01-15',
      'RENT 2027-1 due 2027-01-15',
      'RENT 2027-2 due 2027-02-05',
      'RENT 2027-3 due 2027-03-05',
    ]);
  });

  it('should bill every advance month on the start date', () => {
    const charges = buildLeaseCharges(
      { ...lease, advanceMonths: 2 },
      toCalendarDate('2027-03-31'),
    );

    expect(describeCharges(charges).slice(1)).toEqual([
      'RENT 2027-1 due 2027-01-15',
      'RENT 2027-2 due 2027-01-15',
      'RENT 2027-3 due 2027-03-05',
    ]);
  });

  it('should bill one rent per month of the term and stop there', () => {
    const charges = buildLeaseCharges(lease, toCalendarDate('2030-12-31'));

    const rents = charges.filter((charge) => charge.kind === ChargeKind.RENT);
    expect(rents).toHaveLength(12);
    expect(rents[11]).toMatchObject({ periodYear: 2027, periodMonth: 12 });
  });

  it('should stop at the last day of a lease ended early', () => {
    const charges = buildLeaseCharges(
      { ...lease, endedOn: toCalendarDate('2027-04-20') },
      toCalendarDate('2030-12-31'),
    );

    expect(
      charges.filter((charge) => charge.kind === ChargeKind.RENT),
    ).toHaveLength(4);
  });

  it('should skip a zero deposit', () => {
    const charges = buildLeaseCharges(
      { ...lease, depositAmount: new Prisma.Decimal(0) },
      toCalendarDate('2027-01-31'),
    );

    expect(describeCharges(charges)).toEqual(['RENT 2027-1 due 2027-01-15']);
  });

  it('should bill nothing before the lease starts', () => {
    expect(buildLeaseCharges(lease, toCalendarDate('2026-12-31'))).toEqual([]);
  });
});

describe('buildStayCharge', () => {
  it('should charge the nights and the cleaning fee on check-in', () => {
    const charge = buildStayCharge({
      id: 'stay-1',
      userId: 'user-1',
      checkIn: toCalendarDate('2027-02-27'),
      checkOut: toCalendarDate('2027-03-02'),
      nightlyRate: new Prisma.Decimal('2500.00'),
      cleaningFee: new Prisma.Decimal('500.00'),
    });

    expect(charge).toMatchObject({
      kind: ChargeKind.STAY,
      periodYear: 2027,
      periodMonth: 2,
      dueDate: toCalendarDate('2027-02-27'),
    });
    expect(charge.amountDue.toFixed(2)).toBe('8000.00');
  });
});
