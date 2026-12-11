import type { IProperty, IUnit } from "../types/property";

export function makeUnit(overrides: Partial<IUnit> = {}) {
  return {
    id: "unit-1",
    propertyId: "property-1",
    label: "12B",
    floor: 12,
    areaSqm: 28.5,
    bedrooms: 1,
    bathrooms: 1,
    furnished: true,
    hasElectricMeter: false,
    hasWaterMeter: false,
    hasInternet: false,
    status: "OCCUPIED",
    manualStatus: "VACANT",
    defaultMonthlyRent: 18000,
    defaultNightlyRate: null,
    currentBooking: null,
    nextBooking: null,
    openRepairs: 0,
    ...overrides,
  } satisfies IUnit;
}

export function makeProperty(overrides: Partial<IProperty> = {}) {
  return {
    id: "property-1",
    name: "Lafayette Park Square",
    type: "CONDO",
    addressLine: "Megaworld Blvd, Iloilo Business Park",
    barangay: "San Rafael",
    city: "Iloilo City",
    province: "Iloilo",
    notes: null,
    units: [makeUnit()],
    ...overrides,
  } satisfies IProperty;
}
