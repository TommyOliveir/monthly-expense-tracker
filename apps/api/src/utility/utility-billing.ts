import { BadRequestException, ConflictException } from '@nestjs/common';
import { ChargeKind, Prisma } from '@prisma/client';
import { getChargeStatus } from '@/payment/charge-response';
import { getUtilityDueDate, leaseCovers } from './meter-rules';

// What meter readings and internet bills share: finding the lease that gets
// the bill, and keeping that bill (a charge on the lease) in line.

export const UTILITY_LEASE_SELECT = {
  id: true,
  unitId: true,
  dueDay: true,
  startDate: true,
  endDate: true,
  endedOn: true,
  tenant: { select: { id: true, fullName: true } },
} satisfies Prisma.LeaseSelect;

export type UtilityLease = Prisma.LeaseGetPayload<{
  select: typeof UTILITY_LEASE_SELECT;
}>;

// The charge a reading or bill put on the lease, with what was paid on it.
export const UTILITY_CHARGE_INCLUDE = {
  include: { payments: { select: { amount: true } } },
} satisfies Prisma.ChargeDefaultArgs;

type UtilityCharge = Prisma.ChargeGetPayload<typeof UTILITY_CHARGE_INCLUDE>;

interface IUtilityChargeTarget {
  userId: string;
  kind: ChargeKind;
  year: number;
  month: number;
  amount: Prisma.Decimal;
  description: string;
  // The day the lease must cover (read or billed on); the default due date
  // is the lease's next due day from it.
  billedOn: Date;
  lease: Pick<UtilityLease, 'id' | 'dueDay'> | null;
  // Chosen by the owner; null means with the next rent.
  dueDate: Date | null;
  chargeId: string | null;
}

// Leases on a unit never overlap, so the latest one started by that day is
// the only one that can cover it. `leases` is newest first.
export function findLeaseOn(leases: UtilityLease[], on: Date) {
  const latest = leases.find((lease) => lease.startDate <= on);
  return latest && leaseCovers(latest, on) ? latest : null;
}

// The lease a new reading or bill would go to: the one covering `on`, or
// else the tenant who moved out earlier in the month, so their last bill can
// still be entered (dated on or before their last day). `leases` is newest
// first and holds only leases not over by the 1st.
export function findLeaseToBill(leases: UtilityLease[], on: Date) {
  return leases.find((lease) => lease.startDate <= on) ?? null;
}

// The lease as a row shows it. lastDay (null while open-ended) lets the form
// suggest a day the lease still covers.
export function toRowLease(lease: UtilityLease) {
  return {
    id: lease.id,
    // Lets the form suggest when the bill is due.
    dueDay: lease.dueDay,
    tenant: lease.tenant,
    lastDay: lease.endedOn ?? lease.endDate,
  };
}

// Whether someone rents the unit during the month, so it has a bill to
// enter: one of its leases (already limited to those not over by the 1st)
// started by the month's last day. A tenant who left mid-month still counts.
export function hasLeaseInMonth(leases: UtilityLease[], lastDay: Date) {
  return leases.some((lease) => lease.startDate <= lastDay);
}

// Months strictly before (year, month), back to `from`.
export function earlierPeriodsWhere(year: number, month: number, from: Date) {
  const fromYear = from.getUTCFullYear();
  const fromMonth = from.getUTCMonth() + 1;
  return {
    AND: [
      {
        OR: [
          { periodYear: { lt: year } },
          { periodYear: year, periodMonth: { lt: month } },
        ],
      },
      {
        OR: [
          { periodYear: { gt: fromYear } },
          { periodYear: fromYear, periodMonth: { gte: fromMonth } },
        ],
      },
    ],
  };
}

export function toBillResponse(charge: UtilityCharge, today: Date) {
  const { amountPaid, balance, status } = getChargeStatus(
    charge,
    charge.payments,
    today,
  );
  return {
    id: charge.id,
    dueDate: charge.dueDate,
    amountDue: Number(charge.amountDue),
    amountPaid: Number(amountPaid),
    balance: Number(balance),
    status,
  };
}

/**
 * Creates, updates or removes the bill's charge on the lease, and returns its
 * id, or null when nothing is billed (no lease, or nothing to pay). Never
 * below what is already paid, and a charge with payments can't move to
 * another lease.
 */
export async function syncUtilityCharge(
  tx: Prisma.TransactionClient,
  target: IUtilityChargeTarget,
) {
  const { lease, amount } = target;
  const billTo = lease && amount.gt(0) ? lease : null;

  let charge: { id: string; leaseId: string | null } | null = null;
  if (target.chargeId) {
    // Locked against payments being recorded at the same time.
    await tx.$queryRaw`SELECT 1 FROM "charges" WHERE "id" = ${target.chargeId} FOR UPDATE`;
    const found = await tx.charge.findUnique({
      where: { id: target.chargeId },
      ...UTILITY_CHARGE_INCLUDE,
    });
    if (found) {
      const amountPaid = found.payments.reduce(
        (sum, payment) => sum.plus(payment.amount),
        new Prisma.Decimal(0),
      );
      if (amountPaid.gt(0) && found.leaseId !== lease?.id) {
        throw new ConflictException(
          'This bill has payments from its tenant, and on that day the unit has no lease or another one. Delete the payments first.',
        );
      }
      if (amountPaid.gt(amount)) {
        throw new BadRequestException(
          `Payments already add up to ${amountPaid.toFixed(2)}. Delete one first to lower the amount.`,
        );
      }
      charge = found;
    }
  }

  if (charge && charge.leaseId !== billTo?.id) {
    await tx.charge.delete({ where: { id: charge.id } });
    charge = null;
  }
  if (!billTo) return null;

  const data = {
    description: target.description,
    amountDue: amount,
    dueDate:
      target.dueDate ?? getUtilityDueDate(target.billedOn, billTo.dueDay),
  };
  if (charge) {
    await tx.charge.update({ where: { id: charge.id }, data });
    return charge.id;
  }
  const created = await tx.charge.create({
    data: {
      ...data,
      kind: target.kind,
      periodYear: target.year,
      periodMonth: target.month,
      userId: target.userId,
      leaseId: billTo.id,
    },
    select: { id: true },
  });
  return created.id;
}

/** Locks a bill's charge before deleting it, and refuses when it has payments. */
export async function assertChargeHasNoPayments(
  tx: Prisma.TransactionClient,
  chargeId: string,
  message: string,
) {
  await tx.$queryRaw`SELECT 1 FROM "charges" WHERE "id" = ${chargeId} FOR UPDATE`;
  const payments = await tx.payment.count({ where: { chargeId } });
  if (payments > 0) throw new ConflictException(message);
}
