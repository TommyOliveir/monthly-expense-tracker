import { ChargeKind, MeterUtility, Prisma } from '@prisma/client';

const UTILITY_LABELS: Record<MeterUtility, string> = {
  ELECTRICITY: 'Electricity',
  WATER: 'Water',
};

const USAGE_UNITS: Record<MeterUtility, string> = {
  ELECTRICITY: 'kWh',
  WATER: 'm³',
};

export const UTILITY_CHARGE_KINDS: Record<MeterUtility, ChargeKind> = {
  ELECTRICITY: ChargeKind.ELECTRICITY,
  WATER: ChargeKind.WATER,
};

const READING = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 2 });
const RATE = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

interface ILeaseTerm {
  startDate: Date;
  endDate: Date | null;
  endedOn: Date | null;
}

/**
 * Whether the lease runs on that day: from its first day through endedOn once
 * ended, or through endDate (open-ended without one).
 */
export function leaseCovers(lease: ILeaseTerm, on: Date) {
  if (lease.startDate > on) return false;
  const lastDay = lease.endedOn ?? lease.endDate;
  return lastDay === null || lastDay >= on;
}

/** What the meter counted since the last reading. */
export function getUsage(previous: Prisma.Decimal, current: Prisma.Decimal) {
  return current.minus(previous);
}

/** Usage × rate in pesos, rounded to the centavo. */
export function getUtilityAmount(usage: Prisma.Decimal, rate: Prisma.Decimal) {
  return usage.times(rate).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/**
 * The lease's next due day on or after the reading, so the bill is collected
 * with the rent. Dates are calendar dates (UTC midnight).
 */
export function getUtilityDueDate(readOn: Date, dueDay: number) {
  const year = readOn.getUTCFullYear();
  const month = readOn.getUTCMonth();
  const thisMonth = new Date(Date.UTC(year, month, dueDay));
  return thisMonth >= readOn
    ? thisMonth
    : new Date(Date.UTC(year, month + 1, dueDay));
}

/** The charge's description, e.g. "Electricity: 1,234 → 1,354 kWh (120 × ₱14.50)". */
export function describeUtilityCharge(
  utility: MeterUtility,
  previous: Prisma.Decimal,
  current: Prisma.Decimal,
  rate: Prisma.Decimal,
) {
  const usage = getUsage(previous, current);
  const readings = `${READING.format(previous.toNumber())} → ${READING.format(current.toNumber())} ${USAGE_UNITS[utility]}`;
  const sum = `${READING.format(usage.toNumber())} × ${RATE.format(rate.toNumber())}`;
  return `${UTILITY_LABELS[utility]}: ${readings} (${sum})`.slice(0, 100);
}
