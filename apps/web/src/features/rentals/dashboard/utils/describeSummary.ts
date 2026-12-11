import { formatCurrency, formatPercent } from "@/shared/lib/format";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import type { IDashboardMonth, IOccupancy } from "../types/dashboard";

export function money(amount: number) {
  return formatCurrency(amount, RENT_CURRENCY);
}

export function describeOccupancy(occupancy: IOccupancy) {
  if (occupancy.rate === null) return "No listed units";
  return formatPercent(occupancy.rate);
}

export function describeBookedNights({
  bookedNights,
  availableNights,
}: IOccupancy) {
  if (availableNights === 0) return undefined;
  return `${bookedNights} of ${availableNights} nights booked`;
}

/** "+₱2,000.00 vs. February 2027"; undefined without a previous month. */
export function describeIncomeChange(
  current: number,
  previous: IDashboardMonth | undefined,
  previousLabel: string,
) {
  if (!previous) return undefined;
  const change = current - previous.rentalIncome;
  if (change === 0) return `Same as ${previousLabel}`;
  const sign = change > 0 ? "+" : "−";
  return `${sign}${money(Math.abs(change))} vs. ${previousLabel}`;
}

/** The tallest value on the chart, never 0 so empty months draw no bars. */
export function getChartMax(months: IDashboardMonth[]) {
  return Math.max(
    1,
    ...months.flatMap((month) => [
      month.rentalIncome,
      month.maintenanceExpenses,
    ]),
  );
}
