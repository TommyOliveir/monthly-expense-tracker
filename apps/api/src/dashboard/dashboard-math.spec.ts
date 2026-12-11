import { LeaseStatus, Prisma } from '@prisma/client';
import { toCalendarDate } from '@/common/dates/calendar-date';
import {
  buildMonthTotals,
  countBookedNights,
  getMonthWindow,
  sumPaidInMonth,
} from './dashboard-math';

// March 2027 has 31 nights.
const march = getMonthWindow(2027, 3);

function lease(
  startDate: string,
  endDate: string | null,
  ended?: { status: LeaseStatus; endedOn: string },
) {
  return {
    startDate: toCalendarDate(startDate),
    endDate: endDate ? toCalendarDate(endDate) : null,
    status: ended?.status ?? LeaseStatus.ACTIVE,
    endedOn: ended ? toCalendarDate(ended.endedOn) : null,
  };
}

function stay(checkIn: string, checkOut: string) {
  return {
    checkIn: toCalendarDate(checkIn),
    checkOut: toCalendarDate(checkOut),
  };
}

describe('countBookedNights', () => {
  it('should count every night of an open-ended lease', () => {
    expect(countBookedNights([lease('2026-11-01', null)], [], march)).toBe(31);
  });

  it('should count a lease through its last day', () => {
    expect(
      countBookedNights([lease('2027-03-10', '2027-03-19')], [], march),
    ).toBe(10);
  });

  it('should stop an ended lease after the day it ended', () => {
    expect(
      countBookedNights(
        [
          lease('2027-01-01', '2027-12-31', {
            status: LeaseStatus.TERMINATED,
            endedOn: '2027-03-05',
          }),
        ],
        [],
        march,
      ),
    ).toBe(5);
  });

  it('should count stay nights inside the month only', () => {
    expect(
      countBookedNights(
        [],
        [stay('2027-02-27', '2027-03-03'), stay('2027-03-30', '2027-04-02')],
        march,
      ),
    ).toBe(4);
  });
});

describe('buildMonthTotals', () => {
  it('should total each of the last months, oldest first', () => {
    const totals = buildMonthTotals(
      march,
      3,
      [
        {
          amount: new Prisma.Decimal('0.10'),
          paidOn: toCalendarDate('2027-03-01'),
        },
        {
          amount: new Prisma.Decimal('0.20'),
          paidOn: toCalendarDate('2027-03-31'),
        },
        {
          amount: new Prisma.Decimal('18000'),
          paidOn: toCalendarDate('2027-01-05'),
        },
      ],
      [
        {
          cost: new Prisma.Decimal('1500'),
          costPaidOn: toCalendarDate('2027-02-14'),
        },
      ],
    );

    expect(totals).toEqual([
      { year: 2027, month: 1, rentalIncome: 18000, maintenanceExpenses: 0 },
      { year: 2027, month: 2, rentalIncome: 0, maintenanceExpenses: 1500 },
      { year: 2027, month: 3, rentalIncome: 0.3, maintenanceExpenses: 0 },
    ]);
  });

  it('should cross into the previous year', () => {
    const totals = buildMonthTotals(getMonthWindow(2027, 1), 2, [], []);

    expect(totals.map(({ year, month }) => [year, month])).toEqual([
      [2026, 12],
      [2027, 1],
    ]);
  });
});

describe('sumPaidInMonth', () => {
  it('should add up only the payments made in the month', () => {
    const payments = [
      {
        amount: new Prisma.Decimal('0.10'),
        paidOn: toCalendarDate('2027-03-01'),
      },
      {
        amount: new Prisma.Decimal('0.20'),
        paidOn: toCalendarDate('2027-03-31'),
      },
      {
        amount: new Prisma.Decimal('500'),
        paidOn: toCalendarDate('2027-02-28'),
      },
      {
        amount: new Prisma.Decimal('500'),
        paidOn: toCalendarDate('2027-04-01'),
      },
    ];

    expect(sumPaidInMonth(payments, march)).toBe(0.3);
  });
});
