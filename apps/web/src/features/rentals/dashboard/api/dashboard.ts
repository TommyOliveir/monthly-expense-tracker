import { get } from "@/shared/api/client";
import type { IYearMonth } from "@/shared/lib/yearMonth";
import type { IDashboardSummary } from "../types/dashboard";

export function fetchDashboardSummary({ year, month }: IYearMonth) {
  const query = new URLSearchParams({
    year: String(year),
    month: String(month),
  });
  return get<IDashboardSummary>(`/dashboard/summary?${query.toString()}`);
}
