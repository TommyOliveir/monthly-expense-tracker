import { useQuery } from "@tanstack/react-query";
import type { IYearMonth } from "@/shared/lib/yearMonth";
import { dashboardKeys } from "../queries/dashboardKeys";
import * as dashboardApi from "../api/dashboard";

export function useDashboardSummary(month: IYearMonth) {
  const {
    data: summary,
    isPending: isSummaryLoading,
    error: summaryError,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: dashboardKeys.summary(month),
    queryFn: () => dashboardApi.fetchDashboardSummary(month),
    // It adds up bookings, payments and repairs changed on other pages, so
    // it refreshes on every visit (still showing the saved numbers first).
    staleTime: 0,
  });

  return { summary, isSummaryLoading, summaryError, refetchSummary };
}
