import { Prisma, type Payment } from '@prisma/client';

type ChargeStatus = 'PAID' | 'PARTIAL' | 'UNPAID' | 'OVERDUE';

const PERSON = { select: { id: true, fullName: true } } as const;
const BOOKING_UNIT = {
  select: {
    id: true,
    label: true,
    property: { select: { id: true, name: true } },
  },
} as const;

// Everything a charge row shows: who owes it, for which unit, and what has
// been paid so far.
export const CHARGE_INCLUDE = {
  payments: { orderBy: [{ paidOn: 'asc' }, { createdAt: 'asc' }] },
  lease: {
    select: {
      id: true,
      startDate: true,
      endDate: true,
      endedOn: true,
      tenant: PERSON,
      unit: BOOKING_UNIT,
    },
  },
  stay: {
    select: {
      id: true,
      checkIn: true,
      checkOut: true,
      tenant: PERSON,
      unit: BOOKING_UNIT,
    },
  },
} satisfies Prisma.ChargeInclude;

type ChargeWithDetails = Prisma.ChargeGetPayload<{
  include: typeof CHARGE_INCLUDE;
}>;

/** What has been paid, what is left, and where the charge stands today. */
export function getChargeStatus(
  charge: Pick<ChargeWithDetails, 'amountDue' | 'dueDate'>,
  payments: Pick<Payment, 'amount'>[],
  today: Date,
) {
  const amountPaid = payments.reduce(
    (sum, payment) => sum.plus(payment.amount),
    new Prisma.Decimal(0),
  );
  const balance = Prisma.Decimal.max(charge.amountDue.minus(amountPaid), 0);
  let status: ChargeStatus = 'UNPAID';
  if (balance.isZero()) {
    status = 'PAID';
  } else if (charge.dueDate < today) {
    status = 'OVERDUE';
  } else if (amountPaid.gt(0)) {
    status = 'PARTIAL';
  }
  return { amountPaid, balance, status };
}

// Money leaves the API as numbers (see toExpenseResponse).
export function toPaymentResponse(payment: Payment) {
  return { ...payment, amount: Number(payment.amount) };
}

// Who owes a charge and for which unit: its lease or its stay.
export function toChargeBooking({
  lease,
  stay,
}: Pick<ChargeWithDetails, 'lease' | 'stay'>) {
  if (lease) {
    return {
      kind: 'LEASE' as const,
      id: lease.id,
      from: lease.startDate,
      to: lease.endedOn ?? lease.endDate,
      tenant: lease.tenant,
      unit: lease.unit,
    };
  }
  // The one-parent CHECK constraint rules this out.
  if (!stay) {
    throw new Error('A charge needs a lease or a stay.');
  }
  return {
    kind: 'STAY' as const,
    id: stay.id,
    from: stay.checkIn,
    to: stay.checkOut,
    tenant: stay.tenant,
    unit: stay.unit,
  };
}

export function toChargeResponse(charge: ChargeWithDetails, today: Date) {
  const { payments } = charge;
  const { amountPaid, balance, status } = getChargeStatus(
    charge,
    payments,
    today,
  );
  return {
    id: charge.id,
    kind: charge.kind,
    description: charge.description,
    periodYear: charge.periodYear,
    periodMonth: charge.periodMonth,
    dueDate: charge.dueDate,
    leaseId: charge.leaseId,
    stayId: charge.stayId,
    amountDue: Number(charge.amountDue),
    amountPaid: Number(amountPaid),
    balance: Number(balance),
    status,
    booking: toChargeBooking(charge),
    payments: payments.map(toPaymentResponse),
  };
}
