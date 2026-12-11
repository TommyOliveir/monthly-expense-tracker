import { describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  formatCurrency,
  formatManilaDate,
  formatMonthLabel,
  formatPercent,
  formatShortMonth,
  getCurrencySymbol,
} from "./format";

describe("format helpers", () => {
  it("should format money in the chosen currency", () => {
    expect(formatCurrency(1234.5, "USD")).toBe("$1,234.50");
    expect(formatCurrency(1234.5, "PHP")).toBe("₱1,234.50");
    expect(formatCurrency(1234, "JPY")).toBe("¥1,234");
    expect(formatCurrency(12345.5, "HUF")).toBe("HUF\u00a012,345.50");
  });

  it("should return a short currency symbol for input prefixes", () => {
    expect(getCurrencySymbol("PHP")).toBe("₱");
    expect(getCurrencySymbol("EUR")).toBe("€");
    expect(getCurrencySymbol("HUF")).toBe("Ft");
  });

  it("should format months and percentages", () => {
    expect(formatMonthLabel({ year: 2026, month: 11 })).toBe("November 2026");
    expect(formatShortMonth({ year: 2027, month: 1 })).toBe("Jan");
    expect(formatPercent(0.425)).toBe("43%");
  });

  it("should format stored UTC-midnight dates without shifting the day", () => {
    expect(formatCalendarDate("2026-11-02T00:00:00.000Z")).toBe("Mon, Nov 2");
  });

  it("should show a timestamp as the date in Manila", () => {
    // 4:30 PM UTC on Dec 7 is already 12:30 AM on Dec 8 in Manila.
    expect(formatManilaDate("2026-12-07T16:30:00.000Z")).toBe("Dec 8, 2026");
  });
});
