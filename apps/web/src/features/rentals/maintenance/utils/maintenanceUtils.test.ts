import { describe, expect, it } from "vitest";
import { makeMaintenanceRequest } from "../test-fixtures/maintenanceFixtures";
import {
  canBillTenant,
  filterRequestsByUnit,
  getOpenRequests,
  getStatusActions,
  groupRequests,
} from "./maintenanceRequests";
import { getBillFormValues, validateBillForm } from "./validateBillForm";
import { validatePersonForm } from "./validatePersonForm";
import {
  getRequestFormValues,
  validateRequestForm,
} from "./validateRequestForm";

const TENANT = {
  id: "tenant-1",
  type: "TENANT" as const,
  fullName: "Ana Reyes",
  phone: "0917 1",
};
const ASSIGNEE = {
  id: "person-1",
  name: "Jun",
  phone: "0917 2",
  trade: "PLUMBER" as const,
};

describe("groupRequests", () => {
  it("should put urgent work first, then whatever has waited longest", () => {
    const newer = makeMaintenanceRequest({
      id: "newer",
      reportedOn: "2027-03-09T00:00:00.000Z",
    });
    const older = makeMaintenanceRequest({
      id: "older",
      reportedOn: "2027-03-01T00:00:00.000Z",
    });
    const urgent = makeMaintenanceRequest({
      id: "urgent",
      priority: "URGENT",
      reportedOn: "2027-03-10T00:00:00.000Z",
    });

    const { columns } = groupRequests([newer, older, urgent]);

    expect(columns.OPEN.map((request) => request.id)).toEqual([
      "urgent",
      "older",
      "newer",
    ]);
  });

  it("should keep done and cancelled requests off the board", () => {
    const { columns, closed } = groupRequests([
      makeMaintenanceRequest({ id: "a", status: "IN_PROGRESS" }),
      makeMaintenanceRequest({ id: "b", status: "DONE" }),
      makeMaintenanceRequest({ id: "c", status: "CANCELLED" }),
    ]);

    expect(columns.IN_PROGRESS).toHaveLength(1);
    expect(closed.map((request) => request.id)).toEqual(["b", "c"]);
  });
});

describe("getOpenRequests", () => {
  it("should list waiting repairs, urgent first", () => {
    const open = getOpenRequests([
      makeMaintenanceRequest({ id: "done", status: "DONE" }),
      makeMaintenanceRequest({ id: "normal", status: "IN_PROGRESS" }),
      makeMaintenanceRequest({
        id: "urgent",
        status: "ASSIGNED",
        priority: "URGENT",
      }),
    ]);

    expect(open.map((request) => request.id)).toEqual(["urgent", "normal"]);
  });
});

describe("filterRequestsByUnit", () => {
  it("should keep every request without a unit filter", () => {
    const requests = [makeMaintenanceRequest()];
    expect(filterRequestsByUnit(requests, null)).toBe(requests);
  });

  it("should keep only the unit's requests", () => {
    const other = makeMaintenanceRequest({
      id: "other",
      unit: { id: "unit-2", label: "3A", property: { id: "p", name: "P" } },
    });

    expect(
      filterRequestsByUnit([makeMaintenanceRequest(), other], "unit-2"),
    ).toEqual([other]);
  });
});

describe("getStatusActions", () => {
  it("should offer to start work on a new request first", () => {
    expect(getStatusActions(makeMaintenanceRequest())[0]).toEqual({
      status: "IN_PROGRESS",
      label: "Start work",
    });
  });

  it("should reopen as assigned when someone is still assigned", () => {
    expect(
      getStatusActions(
        makeMaintenanceRequest({ status: "DONE", assignee: ASSIGNEE }),
      ),
    ).toEqual([{ status: "ASSIGNED", label: "Reopen" }]);
  });

  it("should reopen as new without an assignee", () => {
    expect(
      getStatusActions(makeMaintenanceRequest({ status: "CANCELLED" })),
    ).toEqual([{ status: "OPEN", label: "Reopen" }]);
  });
});

describe("canBillTenant", () => {
  it("should allow billing the tenant who reported it once", () => {
    expect(canBillTenant(makeMaintenanceRequest({ tenant: TENANT }))).toBe(
      true,
    );
    expect(
      canBillTenant(
        makeMaintenanceRequest({ tenant: TENANT, chargeId: "charge-1" }),
      ),
    ).toBe(false);
  });

  it("should not bill without a tenant or for a cancelled request", () => {
    expect(canBillTenant(makeMaintenanceRequest())).toBe(false);
    expect(
      canBillTenant(
        makeMaintenanceRequest({ tenant: TENANT, status: "CANCELLED" }),
      ),
    ).toBe(false);
  });
});

describe("validateRequestForm", () => {
  const values = {
    ...getRequestFormValues(undefined, "unit-1"),
    title: "  Leaking sink ",
    reportedOn: "2027-03-08",
  };

  it("should send empty fields as null and the unit apart", () => {
    expect(validateRequestForm(values)).toEqual({
      ok: true,
      unitId: "unit-1",
      payload: {
        title: "Leaking sink",
        description: null,
        priority: "NORMAL",
        reportedOn: "2027-03-08",
        scheduledOn: null,
        cost: null,
        costPaidOn: null,
        tenantId: null,
        assigneeId: null,
      },
    });
  });

  it("should need a cost before the date it was paid", () => {
    const result = validateRequestForm({ ...values, costPaidOn: "2027-03-09" });

    expect(result).toMatchObject({
      ok: false,
      errors: { costPaidOn: "Enter the cost first." },
    });
  });

  it("should need a unit and a title", () => {
    const result = validateRequestForm({ ...values, unitId: "", title: " " });

    expect(result).toMatchObject({
      ok: false,
      errors: {
        unitId: "Choose the unit that needs the repair.",
        title: "Say what needs fixing, like Leaking sink.",
      },
    });
  });

  it("should fill the form from a request", () => {
    expect(
      getRequestFormValues(
        makeMaintenanceRequest({
          cost: 1500,
          costPaidOn: "2027-03-09T00:00:00.000Z",
          assignee: ASSIGNEE,
        }),
      ),
    ).toMatchObject({
      unitId: "unit-1",
      reportedOn: "2027-03-08",
      cost: "1500",
      costPaidOn: "2027-03-09",
      assigneeId: "person-1",
    });
  });
});

describe("validateBillForm", () => {
  it("should start from the repair's cost and title", () => {
    expect(
      getBillFormValues(makeMaintenanceRequest({ cost: 1500 })),
    ).toMatchObject({ amount: "1500", description: "Repair: Leaking sink" });
  });

  it("should need an amount", () => {
    expect(
      validateBillForm({
        amount: "",
        dueDate: "2027-03-20",
        description: "Repair: Leaking sink",
      }),
    ).toMatchObject({ ok: false, errors: { amount: "Enter an amount." } });
  });
});

describe("validatePersonForm", () => {
  it("should trim the fields and send empty notes as null", () => {
    expect(
      validatePersonForm({
        name: " Jun ",
        phone: "0917 555 0101",
        trade: "AIRCON",
        notes: "",
      }),
    ).toEqual({
      ok: true,
      payload: {
        name: "Jun",
        phone: "0917 555 0101",
        trade: "AIRCON",
        notes: null,
      },
    });
  });

  it("should reject a phone number with letters", () => {
    expect(
      validatePersonForm({
        name: "Jun",
        phone: "call me",
        trade: "AIRCON",
        notes: "",
      }),
    ).toMatchObject({
      ok: false,
      errors: { phone: "Enter a number like 0917 123 4567." },
    });
  });
});
