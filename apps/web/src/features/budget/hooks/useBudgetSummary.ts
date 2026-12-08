import { useQuery } from "@tanstack/react-query";
import { IBudgetSummaryParams } from "../types/budget";
import { budgetKeys } from "../queries/budgetKeys";
import * as budgetApi from "../api/budget";

export function useBudgetSummary(params: IBudgetSummaryParams) {
  const {
    data: budgetSummary,
    isPending: isBudgetSummaryLoading,
    isFetching: isBudgetSummaryFetching,
    error: budgetSummaryError,
    refetch: refetchBudgetSummary,
  } = useQuery({
    queryKey: budgetKeys.summaryByMonth(params),
    queryFn: () => budgetApi.fetchBudgetSummary(params),
  });

  return {
    budgetSummary,
    isBudgetSummaryLoading,
    isBudgetSummaryFetching,
    budgetSummaryError,
    refetchBudgetSummary,
  };
}
