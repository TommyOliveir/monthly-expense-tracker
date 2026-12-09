import type { ILeaseWithUnit, IStayWithUnit } from "../types/booking";

const UNIT = {
  id: "unit-1",
  label: "12B",
  property: { id: "property-1", name: "Lafayette Park Square" },
};

export function makeLease(overrides: Partial<ILeaseWithUnit> = {}) {
  return {
    id: "lease-1",
    unitId: UNIT.id,
    tenantId: "tenant-1",
    startDate: "2027-01-01T00:00:00.000Z",
    endDate: "2027-12-31T00:00:00.000Z",
    monthlyRent: 18000,
    dueDay: 5,
    advanceMonths: 1,
    depositMonths: 2,
    depositAmount: 36000,
    status: "ACTIVE",
    endedOn: null,
    notes: null,
    unit: UNIT,
    ...overrides,
  } satisfies ILeaseWithUnit;
}

export function makeStay(overrides: Partial<IStayWithUnit> = {}) {
  return {
    id: "stay-1",
    unitId: UNIT.id,
    tenantId: "tenant-1",
    checkIn: "2027-02-12T00:00:00.000Z",
    checkOut: "2027-02-15T00:00:00.000Z",
    nightlyRate: 2500,
    guests: 2,
    cleaningFee: 500,
    source: "AIRBNB",
    notes: null,
    unit: UNIT,
    ...overrides,
  } satisfies IStayWithUnit;
}
