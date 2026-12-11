import type {
  IMaintenancePerson,
  IMaintenanceRequest,
} from "../types/maintenance";

export function makeMaintenancePerson(
  overrides: Partial<IMaintenancePerson> = {},
) {
  return {
    id: "person-1",
    name: "Jun Villanueva",
    phone: "0917 555 0101",
    trade: "PLUMBER",
    notes: null,
    isActive: true,
    openRequestCount: 0,
    ...overrides,
  } satisfies IMaintenancePerson;
}

export function makeMaintenanceRequest(
  overrides: Partial<IMaintenanceRequest> = {},
) {
  return {
    id: "request-1",
    title: "Leaking sink",
    description: null,
    status: "OPEN",
    priority: "NORMAL",
    reportedOn: "2027-03-08T00:00:00.000Z",
    scheduledOn: null,
    completedOn: null,
    cost: null,
    costPaidOn: null,
    chargeId: null,
    unit: {
      id: "unit-1",
      label: "12B",
      property: { id: "property-1", name: "Lafayette Park Square" },
    },
    tenant: null,
    assignee: null,
    ...overrides,
  } satisfies IMaintenanceRequest;
}
