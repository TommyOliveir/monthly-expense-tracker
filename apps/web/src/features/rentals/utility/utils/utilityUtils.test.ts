import { describe, expect, it } from "vitest";
import {
  makeMeterReading,
  makeMeterRow,
} from "../test-fixtures/utilityFixtures";
import { describeReading, describeUnbilled } from "./describeMeterRow";
import {
  getMeterReadingFormValues,
  getNextRentDate,
  previewMeterBill,
  validateMeterReadingForm,
} from "./meterReadingForm";
import {
  groupMeterRowsByProperty,
  summarizeMeterRows,
} from "./summarizeMeterRows";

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

describe("summarizeMeterRows", () => {
  it("should add up bills and count meters not read yet", () => {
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

    expect(summarizeMeterRows(rows)).toEqual({
      billed: 0.3,
      collected: 0.1,
      unreadCount: 1,
    });
  });
});

describe("groupMeterRowsByProperty", () => {
  it("should keep each property's rows together in order", () => {
    const other = {
      ...makeMeterRow().unit,
      id: "unit-9",
      property: { id: "property-2", name: "La Paz Apartments" },
    };
    const groups = groupMeterRowsByProperty([
      makeMeterRow(),
      makeMeterRow({ unit: other }),
      makeMeterRow({ utility: "WATER" }),
    ]);

    expect(groups.map((group) => group.property.name)).toEqual([
      "Jaro Boarding House",
      "La Paz Apartments",
    ]);
    expect(groups[0].rows).toHaveLength(2);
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
