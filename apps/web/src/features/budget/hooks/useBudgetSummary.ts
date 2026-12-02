import { useQuery } from "@tanstack/react-query";
import { IBudgetSummaryParams } from "@/features/budget/types/budget";
import { budgetKeys } from "@/features/budget/queries/budgetKeys";
import { budgetQueries } from "@/features/budget/queries/budgetQueries";

export function useBudgetSummary(params: IBudgetSummaryParams) {
  const {
    data: budgetSummary,
    isPending: isBudgetSummaryLoading,
    isFetching: isBudgetSummaryFetching,
    error: budgetSummaryError,
    refetch: refetchBudgetSummary,
  } = useQuery({
    queryKey: budgetKeys.summaryByMonth(params),
    queryFn: () => budgetQueries.summary(params),
  });

  return {
    budgetSummary,
    isBudgetSummaryLoading,
    isBudgetSummaryFetching,
    budgetSummaryError,
    refetchBudgetSummary,
  };
}
