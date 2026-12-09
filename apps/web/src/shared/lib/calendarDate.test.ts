import { describe, expect, it } from "vitest";
import {
  addDays,
  countNights,
  getManilaToday,
  isCalendarDate,
} from "./calendarDate";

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
