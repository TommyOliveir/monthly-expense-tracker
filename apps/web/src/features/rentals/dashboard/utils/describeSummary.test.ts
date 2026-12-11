import { describe, expect, it } from "vitest";
import { makeDashboardMonth } from "../test-fixtures/dashboardFixtures";
import {
  describeBookedNights,
  describeIncomeChange,
  describeOccupancy,
  getChartMax,
} from "./describeSummary";

describe("describeOccupancy", () => {
  it("should show the booked share of nights", () => {
    expect(
      describeOccupancy({ bookedNights: 31, availableNights: 62, rate: 0.5 }),
    ).toBe("50%");
  });

  it("should say when there is nothing to book", () => {
    const empty = { bookedNights: 0, availableNights: 0, rate: null };

    expect(describeOccupancy(empty)).toBe("No listed units");
    expect(describeBookedNights(empty)).toBeUndefined();
  });

  it("should count the booked nights", () => {
    expect(
      describeBookedNights({
        bookedNights: 31,
        availableNights: 62,
        rate: 0.5,
      }),
    ).toBe("31 of 62 nights booked");
  });
});

describe("describeIncomeChange", () => {
  const february = makeDashboardMonth({ month: 2, rentalIncome: 18000 });

  it("should compare income with the month before", () => {
    expect(describeIncomeChange(20000, february, "February 2027")).toBe(
      "+₱2,000.00 vs. February 2027",
    );
    expect(describeIncomeChange(17500, february, "February 2027")).toBe(
      "−₱500.00 vs. February 2027",
    );
    expect(describeIncomeChange(18000, february, "February 2027")).toBe(
      "Same as February 2027",
    );
  });

  it("should say nothing without a month before", () => {
    expect(describeIncomeChange(18000, undefined, "")).toBeUndefined();
  });
});

describe("getChartMax", () => {
  it("should use the tallest income or cost", () => {
    expect(
      getChartMax([
        makeDashboardMonth({ rentalIncome: 100, maintenanceExpenses: 400 }),
        makeDashboardMonth({ rentalIncome: 250, maintenanceExpenses: 0 }),
      ]),
    ).toBe(400);
  });

  it("should never be zero", () => {
    expect(
      getChartMax([
        makeDashboardMonth({ rentalIncome: 0, maintenanceExpenses: 0 }),
      ]),
    ).toBe(1);
  });
});
