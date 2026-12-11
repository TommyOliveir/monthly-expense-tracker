import type { IDashboardMonth, IDashboardSummary } from "../types/dashboard";

export function makeDashboardMonth(overrides: Partial<IDashboardMonth> = {}) {
  return {
    year: 2027,
    month: 3,
    rentalIncome: 36000,
    maintenanceExpenses: 1500,
    ...overrides,
  } satisfies IDashboardMonth;
}

// March 2027, after five quieter months.
export function makeDashboardSummary(
  overrides: Partial<IDashboardSummary> = {},
) {
  const months = [10, 11, 12, 1, 2].map((month) =>
    makeDashboardMonth({
      year: month > 3 ? 2026 : 2027,
      month,
      rentalIncome: 18000,
      maintenanceExpenses: 0,
    }),
  );
  return {
    ...makeDashboardMonth(),
    tenantIncome: 33000,
    guestIncome: 3000,
    netIncome: 34500,
    outstanding: 5000,
    utilitiesCollected: 2090,
    occupancy: { bookedNights: 46, availableNights: 62, rate: 46 / 62 },
    months: [...months, makeDashboardMonth()],
    ...overrides,
  } satisfies IDashboardSummary;
}
