import { ChargeKind, Prisma, type Lease, type Stay } from '@prisma/client';
import { addDays, addMonths, daysBetween } from '@/common/dates/calendar-date';

type LeaseTerms = Pick<
  Lease,
  | 'id'
  | 'userId'
  | 'startDate'
  | 'endDate'
  | 'endedOn'
  | 'monthlyRent'
  | 'dueDay'
  | 'advanceMonths'
  | 'depositAmount'
>;

type StayTerms = Pick<
  Stay,
  'id' | 'userId' | 'checkIn' | 'checkOut' | 'nightlyRate' | 'cleaningFee'
>;

// A charge as a lease or stay calls for it (fits charge.createMany).
export type ScheduledCharge = {
  userId: string;
  leaseId?: string;
  stayId?: string;
  kind: ChargeKind;
  periodYear: number;
  periodMonth: number;
  dueDate: Date;
  amountDue: Prisma.Decimal;
};

function toPeriod(date: Date, monthOffset = 0) {
  const index = date.getUTCFullYear() * 12 + date.getUTCMonth() + monthOffset;
  return { periodYear: Math.floor(index / 12), periodMonth: (index % 12) + 1 };
}

/**
 * How many months of rent a lease covers from its start to its last day,
 * counting a started month as a whole one. Null while it is open-ended.
 */
export function countRentMonths(startDate: Date, lastDay: Date | null) {
  if (!lastDay) return null;
  const freeFrom = addDays(lastDay, 1);
  let months = 0;
  while (addMonths(startDate, months) < freeFrom) {
    months += 1;
  }
  return months;
}

/**
 * The deposit and rent charges a lease has up to `through` (inclusive). The
 * advance pays the first months, so they are due on the start date with the
 * deposit (the first month always is); later months are due on the due day.
 */
export function buildLeaseCharges(
  lease: LeaseTerms,
  through: Date,
): ScheduledCharge[] {
  const { startDate } = lease;
  if (startDate > through) return [];

  const owner = { userId: lease.userId, leaseId: lease.id };
  const charges: ScheduledCharge[] = [];
  if (lease.depositAmount.gt(0)) {
    charges.push({
      ...owner,
      kind: ChargeKind.DEPOSIT,
      ...toPeriod(startDate),
      dueDate: startDate,
      amountDue: lease.depositAmount,
    });
  }

  const months =
    countRentMonths(startDate, lease.endedOn ?? lease.endDate) ?? Infinity;
  const paidAtStart = Math.max(lease.advanceMonths, 1);
  for (let index = 0; index < months; index += 1) {
    const period = toPeriod(startDate, index);
    const dueDate =
      index < paidAtStart
        ? startDate
        : new Date(
            Date.UTC(period.periodYear, period.periodMonth - 1, lease.dueDay),
          );
    if (dueDate > through) break;
    charges.push({
      ...owner,
      kind: ChargeKind.RENT,
      ...period,
      dueDate,
      amountDue: lease.monthlyRent,
    });
  }
  return charges;
}

/** A stay is paid as one charge: nights × rate + cleaning, due on check-in. */
export function buildStayCharge(stay: StayTerms): ScheduledCharge {
  const nights = daysBetween(stay.checkIn, stay.checkOut);
  return {
    userId: stay.userId,
    stayId: stay.id,
    kind: ChargeKind.STAY,
    ...toPeriod(stay.checkIn),
    dueDate: stay.checkIn,
    amountDue: stay.nightlyRate.times(nights).plus(stay.cleaningFee),
  };
}
