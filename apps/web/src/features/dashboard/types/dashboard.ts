import type { IYearMonth } from "@/shared/lib/yearMonth";

export interface IDashboardMonth extends IYearMonth {
  // Payments received that month, deposits left out.
  rentalIncome: number;
  // Repair costs paid that month.
  maintenanceExpenses: number;
}

export interface IOccupancy {
  bookedNights: number;
  // Nights in the month × listed units.
  availableNights: number;
  // null without any listed unit.
  rate: number | null;
}

export interface IDashboardSummary extends IDashboardMonth {
  netIncome: number;
  // Still owed on charges due by the end of the month.
  outstanding: number;
  occupancy: IOccupancy;
  // The selected month and the five before it, oldest first.
  months: IDashboardMonth[];
}
