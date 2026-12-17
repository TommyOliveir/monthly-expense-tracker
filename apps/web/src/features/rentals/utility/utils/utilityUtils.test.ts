import { describe, expect, it } from "vitest";
import {
  makeInternetEntry,
  makeInternetRow,
  makeMeterReading,
  makeMeterRow,
} from "../test-fixtures/utilityFixtures";
import { describeReading, describeUnbilled } from "./describeMeterRow";
import {
  describeInternetUnbilled,
  getInternetBillFormValues,
  validateInternetBillForm,
} from "./internetBillForm";
import {
  getMeterReadingFormValues,
  getNextRentDate,
  previewMeterBill,
  validateMeterReadingForm,
} from "./meterReadingForm";
import { groupUtilityRowsByUnit } from "./groupUtilityRows";
import { summarizeUtilityRows } from "./summarizeMeterRows";
import {
  describeLeaseEnded,
  getLeaseOnDay,
  getSuggestedEntryDay,
} from "./utilityLease";

const march = { year: 2027, month: 3 };
const values = {
  readOn: "2027-03-31",
  previousReading: "1,000",
  currentReading: "1120",
  rate: "14.50",
  dueDate: "",
};

describe("getMeterReadingFormValues", () => {
  it("should start from last month's reading and rate", () => {
    expect(
      getMeterReadingFormValues(makeMeterRow(), "2027-03-31T00:00:00.000Z"),
    ).toEqual({
      readOn: "2027-03-31",
      previousReading: "1000",
      currentReading: "",
      rate: "14.5",
      dueDate: "2027-04-05",
    });
  });

  it("should keep a saved bill's due date, and none without a lease", () => {
    const billed = makeMeterRow({
      reading: makeMeterReading(),
      bill: {
        id: "charge-1",
        dueDate: "2027-04-15T00:00:00.000Z",
        amountDue: 1740,
        amountPaid: 0,
        balance: 1740,
        status: "UNPAID",
      },
    });

    expect(getMeterReadingFormValues(billed, "2027-03-31").dueDate).toBe(
      "2027-04-15",
    );
    expect(
      getMeterReadingFormValues(makeMeterRow({ lease: null }), "2027-03-31")
        .dueDate,
    ).toBe("");
  });

  it("should load a saved reading for editing", () => {
    const row = makeMeterRow({
      reading: makeMeterReading({ readOn: "2027-03-28T00:00:00.000Z" }),
    });

    expect(getMeterReadingFormValues(row, "2027-03-31")).toMatchObject({
      readOn: "2027-03-28",
      currentReading: "1120",
    });
  });
});

describe("getNextRentDate", () => {
  it("should find the rent day on or after the reading, like the API", () => {
    expect(getNextRentDate("2027-03-02", 5)).toBe("2027-03-05");
    expect(getNextRentDate("2027-03-05", 5)).toBe("2027-03-05");
    expect(getNextRentDate("2026-12-10", 5)).toBe("2027-01-05");
  });
});

describe("previewMeterBill", () => {
  it("should multiply usage by the rate", () => {
    expect(previewMeterBill(values)).toEqual({
      usage: 120,
      rate: 14.5,
      amount: 1740,
    });
  });

  it("should round half a centavo up, like the API", () => {
    expect(
      previewMeterBill({
        ...values,
        previousReading: "0",
        currentReading: "3.33",
        rate: "1.5",
      })?.amount,
    ).toBe(5);
  });

  it("should wait for valid numbers", () => {
    expect(previewMeterBill({ ...values, currentReading: "" })).toBeNull();
    expect(previewMeterBill({ ...values, currentReading: "900" })).toBeNull();
  });
});

describe("validateMeterReadingForm", () => {
  it("should accept a first reading of zero", () => {
    expect(
      validateMeterReadingForm(
        { ...values, previousReading: "0" },
        march,
        "2027-04-02",
      ),
    ).toEqual({
      ok: true,
      payload: {
        readOn: "2027-03-31",
        previousReading: 0,
        currentReading: 1120,
        rate: 14.5,
      },
    });
  });

  it("should send a chosen due date, never one before the reading", () => {
    const due = validateMeterReadingForm(
      { ...values, dueDate: "2027-04-01" },
      march,
      "2027-04-02",
    );
    const early = validateMeterReadingForm(
      { ...values, dueDate: "2027-03-30" },
      march,
      "2027-04-02",
    );

    expect(due.ok && due.payload.dueDate).toBe("2027-04-01");
    expect(early.ok || early.errors.dueDate).toBe(
      "It can't be due before the meter was read.",
    );
  });

  it("should reject a reading lower than the previous one", () => {
    const result = validateMeterReadingForm(
      { ...values, currentReading: "999" },
      march,
      "2027-04-02",
    );

    expect(result.ok || result.errors.currentReading).toBe(
      "It can't be lower than the previous reading.",
    );
  });

  it("should keep the reading day within the month and not in the future", () => {
    const early = validateMeterReadingForm(
      { ...values, readOn: "2027-02-28" },
      march,
      "2027-04-02",
    );
    const future = validateMeterReadingForm(values, march, "2027-03-30");

    expect(early.ok || early.errors.readOn).toBe(
      "Read it on or after the 1st of this month.",
    );
    expect(future.ok || future.errors.readOn).toBe(
      "The reading can't be in the future.",
    );
  });

  it("should allow four decimals in the rate only", () => {
    const result = validateMeterReadingForm(
      { ...values, rate: "14.12345", currentReading: "1120.123" },
      march,
      "2027-04-02",
    );

    expect(result.ok || result.errors).toEqual({
      rate: "Use at most 4 decimal places.",
      currentReading: "Use at most 2 decimal places.",
    });
  });
});

describe("summarizeUtilityRows", () => {
  it("should add up meter and internet bills and count what isn't entered", () => {
    const bill = {
      id: "charge-1",
      dueDate: "2027-04-05T00:00:00.000Z",
      amountDue: 0.1,
      amountPaid: 0.1,
      balance: 0,
      status: "PAID" as const,
    };
    const rows = [
      makeMeterRow({ reading: makeMeterReading(), bill }),
      makeMeterRow({
        reading: makeMeterReading(),
        bill: { ...bill, amountDue: 0.2, amountPaid: 0 },
      }),
      makeMeterRow(),
    ];
    const internetRows = [
      makeInternetRow({
        entry: makeInternetEntry(),
        bill: { ...bill, amountDue: 0.4, amountPaid: 0.2 },
      }),
      makeInternetRow(),
    ];

    expect(summarizeUtilityRows(rows, internetRows)).toEqual({
      billed: 0.7,
      collected: 0.3,
      toEnterCount: 2,
    });
  });
});

describe("groupUtilityRowsByUnit", () => {
  const laPaz = { id: "property-2", name: "La Paz Apartments" };

  it("should put a unit's meters and internet on one card, electricity first", () => {
    const [property] = groupUtilityRowsByUnit(
      [makeMeterRow({ utility: "WATER" }), makeMeterRow()],
      [makeInternetRow()],
    );

    expect(property.units).toHaveLength(1);
    expect(property.units[0].meters.map((row) => row.utility)).toEqual([
      "ELECTRICITY",
      "WATER",
    ]);
    expect(property.units[0].internet).not.toBeNull();
  });

  it("should give a unit with internet only its own card", () => {
    const [property] = groupUtilityRowsByUnit(
      [makeMeterRow()],
      [
        makeInternetRow({
          unit: { ...makeInternetRow().unit, id: "unit-2", label: "Room 2" },
        }),
      ],
    );

    expect(property.units.map((unit) => unit.unit.label)).toEqual([
      "Room 1",
      "Room 2",
    ]);
    expect(property.units[1].meters).toEqual([]);
  });

  it("should sort properties by name and units by label", () => {
    const groups = groupUtilityRowsByUnit(
      [
        makeMeterRow({
          unit: { id: "unit-9", label: "A1", property: laPaz },
        }),
        makeMeterRow({
          unit: { ...makeMeterRow().unit, id: "unit-3", label: "Room 3" },
        }),
        makeMeterRow(),
      ],
      [],
    );

    expect(groups.map((group) => group.property.name)).toEqual([
      "Jaro Boarding House",
      "La Paz Apartments",
    ]);
    expect(groups[0].units.map((unit) => unit.unit.label)).toEqual([
      "Room 1",
      "Room 3",
    ]);
  });

  it("should count the lines entered in each property", () => {
    const [property] = groupUtilityRowsByUnit(
      [
        makeMeterRow({ reading: makeMeterReading() }),
        makeMeterRow({ utility: "WATER" }),
      ],
      [makeInternetRow({ entry: makeInternetEntry() })],
    );

    expect(property.enteredCount).toBe(2);
    expect(property.totalCount).toBe(3);
  });

  it("should name the tenant once when every line bills the same lease", () => {
    const [property] = groupUtilityRowsByUnit(
      [makeMeterRow(), makeMeterRow({ utility: "WATER" })],
      [makeInternetRow()],
    );

    expect(property.units[0].lease?.tenant.fullName).toBe("Maria Santos");
  });

  it("should keep a unit without a lease as null", () => {
    const [property] = groupUtilityRowsByUnit(
      [makeMeterRow({ lease: null })],
      [makeInternetRow({ lease: null })],
    );

    expect(property.units[0].lease).toBeNull();
  });

  it("should leave the tenant to each line when the lines bill different leases", () => {
    const [property] = groupUtilityRowsByUnit(
      [
        makeMeterRow(),
        makeMeterRow({
          utility: "WATER",
          lease: {
            id: "lease-2",
            dueDay: 1,
            tenant: { id: "tenant-2", fullName: "Juan Cruz" },
            lastDay: null,
          },
        }),
      ],
      [],
    );

    expect(property.units[0].lease).toBeUndefined();
  });
});

describe("describeMeterRow", () => {
  it("should show the readings and the sum", () => {
    expect(describeReading("ELECTRICITY", makeMeterReading())).toBe(
      "1,000 → 1,120 kWh · 120 kWh × ₱14.50",
    );
  });

  it("should say why a reading has no bill", () => {
    expect(
      describeUnbilled(
        makeMeterRow({ reading: makeMeterReading(), lease: null }),
      ),
    ).toBe("Not billed: no lease on Mar 31, 2027.");
    expect(
      describeUnbilled(
        makeMeterRow({ reading: makeMeterReading({ usage: 0, amount: 0 }) }),
      ),
    ).toBe("No usage, so nothing to bill.");
    expect(describeUnbilled(makeMeterRow())).toBeNull();
  });
});

describe("getInternetBillFormValues", () => {
  it("should start from last month's amount and the next rent day", () => {
    expect(
      getInternetBillFormValues(makeInternetRow(), "2027-03-31T00:00:00.000Z"),
    ).toEqual({
      billedOn: "2027-03-31",
      amount: "1299",
      dueDate: "2027-04-05",
    });
  });

  it("should show the saved bill when there is one", () => {
    expect(
      getInternetBillFormValues(
        makeInternetRow({
          entry: makeInternetEntry({
            billedOn: "2027-03-15T00:00:00.000Z",
            amount: 1500,
          }),
          bill: {
            id: "charge-1",
            dueDate: "2027-03-20T00:00:00.000Z",
            amountDue: 1500,
            amountPaid: 0,
            balance: 1500,
            status: "UNPAID",
          },
        }),
        "2027-03-31T00:00:00.000Z",
      ),
    ).toEqual({
      billedOn: "2027-03-15",
      amount: "1500",
      dueDate: "2027-03-20",
    });
  });

  it("should leave the amount and due date empty without history or lease", () => {
    expect(
      getInternetBillFormValues(
        makeInternetRow({ suggestedAmount: null, lease: null }),
        "2027-03-31T00:00:00.000Z",
      ),
    ).toEqual({ billedOn: "2027-03-31", amount: "", dueDate: "" });
  });
});

describe("validateInternetBillForm", () => {
  const internetValues = {
    billedOn: "2027-03-31",
    amount: "1,299.50",
    dueDate: "",
  };

  it("should build the payload without a due date when none is picked", () => {
    expect(
      validateInternetBillForm(internetValues, march, "2027-04-02"),
    ).toEqual({
      ok: true,
      payload: { billedOn: "2027-03-31", amount: 1299.5 },
    });
  });

  it("should send the picked due date", () => {
    expect(
      validateInternetBillForm(
        { ...internetValues, dueDate: "2027-04-05" },
        march,
        "2027-04-02",
      ),
    ).toEqual({
      ok: true,
      payload: {
        billedOn: "2027-03-31",
        amount: 1299.5,
        dueDate: "2027-04-05",
      },
    });
  });

  it("should reject a bill day outside the month's range", () => {
    expect(
      validateInternetBillForm(
        { ...internetValues, billedOn: "2027-02-28" },
        march,
        "2027-04-02",
      ),
    ).toEqual({
      ok: false,
      errors: { billedOn: "Bill it on or after the 1st of this month." },
    });
    expect(
      validateInternetBillForm(internetValues, march, "2027-03-30"),
    ).toEqual({
      ok: false,
      errors: { billedOn: "The bill date can't be in the future." },
    });
  });

  it("should reject a missing amount and a due date before the bill day", () => {
    const result = validateInternetBillForm(
      { billedOn: "2027-03-31", amount: "", dueDate: "2027-03-30" },
      march,
      "2027-04-02",
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.amount).toBeDefined();
    expect(result.errors.dueDate).toBe(
      "It can't be due before the day you bill it.",
    );
  });
});

describe("describeInternetUnbilled", () => {
  it("should say why a saved bill has no charge", () => {
    expect(
      describeInternetUnbilled(
        makeInternetRow({ entry: makeInternetEntry(), lease: null }),
      ),
    ).toBe("Not billed: no lease on Mar 31, 2027.");
    expect(
      describeInternetUnbilled(
        makeInternetRow({ entry: makeInternetEntry({ amount: 0 }) }),
      ),
    ).toBe("Nothing to bill for this month.");
    expect(describeInternetUnbilled(makeInternetRow())).toBeNull();
  });
});

describe("utilityLease", () => {
  const departed = {
    id: "lease-1",
    dueDay: 5,
    tenant: { id: "tenant-1", fullName: "Maria Santos" },
    lastDay: "2027-03-15T00:00:00.000Z",
  };

  it("should suggest the departing tenant's last day when it comes first", () => {
    expect(getSuggestedEntryDay(departed, "2027-03-31T00:00:00.000Z")).toBe(
      "2027-03-15",
    );
    expect(getSuggestedEntryDay(departed, "2027-03-10T00:00:00.000Z")).toBe(
      "2027-03-10",
    );
    expect(getSuggestedEntryDay(null, "2027-03-31T00:00:00.000Z")).toBe(
      "2027-03-31",
    );
  });

  it("should bill the lease only up to its last day", () => {
    expect(getLeaseOnDay(departed, "2027-03-15")).toBe(departed);
    expect(getLeaseOnDay(departed, "2027-03-16")).toBeNull();
    expect(getLeaseOnDay(null, "2027-03-15")).toBeNull();
    expect(
      getLeaseOnDay({ ...departed, lastDay: null }, "2027-03-31"),
    ).not.toBeNull();
  });

  it("should say when the lease ended once it is over", () => {
    expect(describeLeaseEnded(departed, "2027-03-31")).toBe(
      "lease ended Mar 15, 2027",
    );
    expect(describeLeaseEnded(departed, "2027-03-15")).toBeNull();
    expect(describeLeaseEnded({ ...departed, lastDay: null })).toBeNull();
  });

  it("should start a departing tenant's reading on their last day", () => {
    expect(
      getMeterReadingFormValues(
        makeMeterRow({
          lease: { ...departed },
        }),
        "2027-03-31T00:00:00.000Z",
      ),
    ).toMatchObject({ readOn: "2027-03-15", dueDate: "2027-04-05" });
    expect(
      getInternetBillFormValues(
        makeInternetRow({ lease: { ...departed } }),
        "2027-03-31T00:00:00.000Z",
      ),
    ).toMatchObject({ billedOn: "2027-03-15", dueDate: "2027-04-05" });
  });
});
