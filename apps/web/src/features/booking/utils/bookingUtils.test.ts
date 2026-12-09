import { describe, expect, it } from "vitest";
import { makeLease, makeStay } from "../test-fixtures/bookingFixtures";
import { getLeaseState } from "./bookingLabels";
import {
  addDays,
  countNights,
  getManilaToday,
  isCalendarDate,
} from "./calendarDate";
import { parseOptionalAmount } from "./parseFormNumber";
import { getLeaseFormValues, validateLeaseForm } from "./validateLeaseForm";
import {
  getStayFormValues,
  getStayTotal,
  validateStayForm,
} from "./validateStayForm";

describe("calendarDate", () => {
  it("should use Manila's date, 8 hours ahead of UTC", () => {
    expect(getManilaToday(new Date("2026-12-09T16:30:00Z"))).toBe("2026-12-10");
  });

  it("should count nights across a month end", () => {
    expect(countNights("2027-01-30", "2027-02-02")).toBe(3);
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
  });

  it("should reject dates that don't exist", () => {
    expect(isCalendarDate("2027-02-29")).toBe(false);
    expect(isCalendarDate("2028-02-29")).toBe(true);
  });
});

describe("parseOptionalAmount", () => {
  it("should allow zero and fall back when empty", () => {
    expect(parseOptionalAmount("0", 99)).toEqual({ ok: true, value: 0 });
    expect(parseOptionalAmount(" ", 99)).toEqual({ ok: true, value: 99 });
  });
});

describe("getLeaseState", () => {
  it("should tell upcoming, current and overdue-to-end leases apart", () => {
    const lease = makeLease();

    expect(getLeaseState(lease, "2026-12-31")).toBe("UPCOMING");
    expect(getLeaseState(lease, "2027-12-31")).toBe("CURRENT");
    expect(getLeaseState(lease, "2028-01-01")).toBe("EXPIRED");
  });

  it("should keep a closed lease's status", () => {
    expect(
      getLeaseState(makeLease({ status: "TERMINATED" }), "2027-06-01"),
    ).toBe("TERMINATED");
  });
});

describe("validateLeaseForm", () => {
  it("should default the deposit to months × rent", () => {
    const result = validateLeaseForm({
      ...getLeaseFormValues(),
      unitId: "unit-1",
      startDate: "2027-01-01",
      monthlyRent: "18,000",
      depositMonths: "2",
      depositAmount: "",
    });

    expect(result).toMatchObject({
      ok: true,
      unitId: "unit-1",
      payload: {
        endDate: null,
        monthlyRent: 18000,
        depositAmount: 36000,
      },
    });
  });

  it("should reject an end date before the start", () => {
    const result = validateLeaseForm({
      ...getLeaseFormValues(makeLease()),
      endDate: "2026-12-31",
    });

    expect(result).toEqual({
      ok: false,
      errors: { endDate: "The end date can't be before the start." },
    });
  });
});

describe("validateStayForm", () => {
  it("should total the nights and the cleaning fee", () => {
    expect(getStayTotal(getStayFormValues(makeStay()))).toEqual({
      nights: 3,
      total: 8000,
    });
  });

  it("should require at least one night", () => {
    const result = validateStayForm({
      ...getStayFormValues(makeStay()),
      checkOut: "2027-02-12",
    });

    expect(result.ok).toBe(false);
    expect(!result.ok && result.errors.checkOut).toBe(
      "Check-out must be after check-in.",
    );
  });

  it("should send an empty cleaning fee as zero", () => {
    const result = validateStayForm({
      ...getStayFormValues(makeStay()),
      cleaningFee: "",
    });

    expect(result.ok && result.payload.cleaningFee).toBe(0);
  });
});
