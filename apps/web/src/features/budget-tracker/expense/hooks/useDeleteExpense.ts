import { useMutation, useQueryClient } from "@tanstack/react-query";
import { budgetKeys } from "@/features/budget-tracker/budget/queries/budgetKeys";
import { expenseKeys } from "../queries/expenseKeys";
import * as expenseApi from "../api/expense";

export function useDeleteExpense() {
  const queryClient = useQueryClient();

  const {
    mutate: deleteExpense,
    isPending: isDeletingExpense,
    error: deleteExpenseError,
  } = useMutation({
    mutationFn: (id: string) => expenseApi.deleteExpense(id),
    onSuccess: () => {
      // The budget summary carries the expense list and totals, so refresh both.
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      queryClient.invalidateQueries({ queryKey: budgetKeys.all });
    },
  });

  return {
    deleteExpense,
    isDeletingExpense,
    deleteExpenseError,
  };
}
