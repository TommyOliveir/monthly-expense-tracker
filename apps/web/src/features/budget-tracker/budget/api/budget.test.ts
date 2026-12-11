import { describe, expect, it, vi } from "vitest";
import { get, post } from "@/shared/api/client";
import { fetchBudgetSummary, setBudget } from "./budget";

vi.mock("@/shared/api/client", () => ({ get: vi.fn(), post: vi.fn() }));

describe("budget api", () => {
  it("should request the summary for the given month", () => {
    fetchBudgetSummary({ month: 3, year: 2026 });

    expect(get).toHaveBeenCalledWith("/budget/summary?month=3&year=2026");
  });

  it("should post the budget for the month", () => {
    setBudget({ month: 3, year: 2026, amount: 15000 });

    expect(post).toHaveBeenCalledWith("/budget", {
      month: 3,
      year: 2026,
      amount: 15000,
    });
  });
});
