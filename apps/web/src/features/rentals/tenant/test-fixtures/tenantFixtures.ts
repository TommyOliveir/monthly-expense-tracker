import type { ITenant, ITenantListItem } from "../types/tenant";

export function makeTenant(overrides: Partial<ITenant> = {}) {
  return {
    id: "tenant-1",
    type: "TENANT",
    fullName: "Maria Dela Cruz",
    phone: "0917 123 4567",
    email: "maria@example.com",
    govIdType: "PASSPORT",
    govIdLast4: "567A",
    notes: null,
    ...overrides,
  } satisfies ITenant;
}

export function makeTenantListItem(overrides: Partial<ITenantListItem> = {}) {
  return {
    ...makeTenant(),
    currentBooking: null,
    nextBooking: null,
    ...overrides,
  } satisfies ITenantListItem;
}
