import { useMutation, useQueryClient } from "@tanstack/react-query";
import { budgetKeys } from "@/features/budget-tracker/budget/queries/budgetKeys";
import { expenseKeys } from "../queries/expenseKeys";
import * as expenseApi from "../api/expense";
import type { IUpdateExpensePayload } from "../types/expense";

interface IUpdateExpenseVariables {
  id: string;
  payload: IUpdateExpensePayload;
}

export function useUpdateExpense() {
  const queryClient = useQueryClient();

  const {
    mutate: updateExpense,
    isPending: isUpdatingExpense,
    error: updateExpenseError,
  } = useMutation({
    mutationFn: ({ id, payload }: IUpdateExpenseVariables) =>
      expenseApi.updateExpense(id, payload),
    onSuccess: () => {
      // The budget summary carries the expense list and totals, so refresh both.
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      queryClient.invalidateQueries({ queryKey: budgetKeys.all });
    },
  });

  return {
    updateExpense,
    isUpdatingExpense,
    updateExpenseError,
  };
}
