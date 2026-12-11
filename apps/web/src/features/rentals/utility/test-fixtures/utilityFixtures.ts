import type { IMeterReading, IMeterRow } from "../types/utility";

export function makeMeterReading(overrides: Partial<IMeterReading> = {}) {
  return {
    id: "reading-1",
    readOn: "2027-03-31T00:00:00.000Z",
    previousReading: 1000,
    currentReading: 1120,
    rate: 14.5,
    usage: 120,
    amount: 1740,
    ...overrides,
  } satisfies IMeterReading;
}

export function makeMeterRow(overrides: Partial<IMeterRow> = {}) {
  return {
    unit: {
      id: "unit-1",
      label: "Room 1",
      property: { id: "property-1", name: "Jaro Boarding House" },
    },
    utility: "ELECTRICITY",
    reading: null,
    suggestedPrevious: 1000,
    suggestedRate: 14.5,
    lease: {
      id: "lease-1",
      dueDay: 5,
      tenant: { id: "tenant-1", fullName: "Maria Santos" },
    },
    bill: null,
    ...overrides,
  } satisfies IMeterRow;
}
