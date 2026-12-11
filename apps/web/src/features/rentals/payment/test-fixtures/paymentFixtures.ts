import type { ICharge, IPayment, IRecentPayment } from "../types/payment";

export function makePayment(overrides: Partial<IPayment> = {}) {
  return {
    id: "payment-1",
    chargeId: "charge-1",
    amount: 5000,
    paidOn: "2027-03-06T00:00:00.000Z",
    method: "GCASH",
    reference: "1234 567 890",
    notes: null,
    ...overrides,
  } satisfies IPayment;
}

export function makeCharge(overrides: Partial<ICharge> = {}) {
  return {
    id: "charge-1",
    kind: "RENT",
    description: null,
    periodYear: 2027,
    periodMonth: 3,
    dueDate: "2027-03-05T00:00:00.000Z",
    leaseId: "lease-1",
    stayId: null,
    amountDue: 18000,
    amountPaid: 0,
    balance: 18000,
    status: "UNPAID",
    booking: {
      kind: "LEASE",
      id: "lease-1",
      from: "2027-01-15T00:00:00.000Z",
      to: "2028-01-14T00:00:00.000Z",
      tenant: { id: "tenant-1", fullName: "Maria Dela Cruz" },
      unit: {
        id: "unit-1",
        label: "12B",
        property: { id: "property-1", name: "Lafayette Park Square" },
      },
    },
    payments: [],
    ...overrides,
  } satisfies ICharge;
}

// A guest's stay charge, due on check-in day.
export function makeStayCharge(overrides: Partial<ICharge> = {}) {
  const charge = makeCharge();
  return makeCharge({
    id: "stay-charge-1",
    kind: "STAY",
    periodYear: null,
    periodMonth: null,
    dueDate: "2027-03-12T00:00:00.000Z",
    leaseId: null,
    stayId: "stay-1",
    amountDue: 2500,
    balance: 2500,
    booking: {
      ...charge.booking,
      kind: "STAY",
      id: "stay-1",
      from: "2027-03-12T00:00:00.000Z",
      to: "2027-03-14T00:00:00.000Z",
      tenant: { id: "guest-1", fullName: "Jose Rizal" },
    },
    ...overrides,
  });
}

export function makeRecentPayment(
  overrides: Partial<IRecentPayment> = {},
  charge: ICharge = makeCharge(),
) {
  return {
    ...makePayment({ chargeId: charge.id }),
    charge: {
      id: charge.id,
      kind: charge.kind,
      description: charge.description,
      periodYear: charge.periodYear,
      periodMonth: charge.periodMonth,
      booking: charge.booking,
    },
    ...overrides,
  } satisfies IRecentPayment;
}
