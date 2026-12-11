import { LeaseStatus, Prisma } from '@prisma/client';
import { addDays, daysBetween } from '@/common/dates/calendar-date';

interface ILeaseDates {
  startDate: Date;
  endDate: Date | null;
  status: LeaseStatus;
  endedOn: Date | null;
}

interface IStayDates {
  checkIn: Date;
  checkOut: Date;
}

export interface IMonthWindow {
  // First day of the month and first day of the next one, UTC midnight.
  from: Date;
  until: Date;
}

export interface IMonthTotals {
  year: number;
  month: number;
  rentalIncome: number;
  maintenanceExpenses: number;
}

export function getMonthWindow(year: number, month: number): IMonthWindow {
  return {
    from: new Date(Date.UTC(year, month - 1, 1)),
    until: new Date(Date.UTC(year, month, 1)),
  };
}

// The nights from `from` up to (not including) `until` that fall in the month;
// `until` null is open-ended.
function nightsInMonth(from: Date, until: Date | null, window: IMonthWindow) {
  const start = from > window.from ? from : window.from;
  const end = until && until < window.until ? until : window.until;
  return Math.max(0, daysBetween(start, end));
}

// A lease covers its last day too: up to endedOn + 1 once ended, endDate + 1
// while active, open-ended without an end date (same as assertUnitIsFree).
function leaseUntil(lease: ILeaseDates) {
  if (lease.status !== LeaseStatus.ACTIVE && lease.endedOn) {
    return addDays(lease.endedOn, 1);
  }
  return lease.endDate ? addDays(lease.endDate, 1) : null;
}

/**
 * Nights of the month one unit is booked. Bookings on a unit never overlap,
 * so their nights add up; the month's length caps it anyway.
 */
export function countBookedNights(
  leases: ILeaseDates[],
  stays: IStayDates[],
  window: IMonthWindow,
) {
  const nights =
    leases.reduce(
      (sum, lease) =>
        sum + nightsInMonth(lease.startDate, leaseUntil(lease), window),
      0,
    ) +
    stays.reduce(
      (sum, stay) => sum + nightsInMonth(stay.checkIn, stay.checkOut, window),
      0,
    );
  return Math.min(nights, daysBetween(window.from, window.until));
}

function toMonthKey(date: Date) {
  return `${date.getUTCFullYear()}-${date.getUTCMonth() + 1}`;
}

/**
 * Income and repair costs per month for the `count` months ending with
 * `last` (oldest first). Sums stay Decimal until the end so pesos add up
 * exactly.
 */
export function buildMonthTotals(
  last: IMonthWindow,
  count: number,
  payments: { amount: Prisma.Decimal; paidOn: Date }[],
  repairs: { cost: Prisma.Decimal | null; costPaidOn: Date | null }[],
): IMonthTotals[] {
  const income = new Map<string, Prisma.Decimal>();
  const expenses = new Map<string, Prisma.Decimal>();
  const add = (
    totals: Map<string, Prisma.Decimal>,
    date: Date,
    amount: Prisma.Decimal,
  ) => {
    const key = toMonthKey(date);
    totals.set(key, (totals.get(key) ?? new Prisma.Decimal(0)).add(amount));
  };

  for (const payment of payments) add(income, payment.paidOn, payment.amount);
  for (const repair of repairs) {
    if (repair.cost && repair.costPaidOn) {
      add(expenses, repair.costPaidOn, repair.cost);
    }
  }

  return Array.from({ length: count }, (_, index) => {
    const first = new Date(
      Date.UTC(
        last.from.getUTCFullYear(),
        last.from.getUTCMonth() - (count - 1 - index),
        1,
      ),
    );
    const key = toMonthKey(first);
    return {
      year: first.getUTCFullYear(),
      month: first.getUTCMonth() + 1,
      rentalIncome: Number(income.get(key) ?? 0),
      maintenanceExpenses: Number(expenses.get(key) ?? 0),
    };
  });
}

/** Payments received in the month, e.g. utility bills kept out of income. */
export function sumPaidInMonth(
  payments: { amount: Prisma.Decimal; paidOn: Date }[],
  window: IMonthWindow,
) {
  const total = payments
    .filter(
      (payment) =>
        payment.paidOn >= window.from && payment.paidOn < window.until,
    )
    .reduce((sum, payment) => sum.add(payment.amount), new Prisma.Decimal(0));
  return Number(total);
}
