import { useMutation, useQueryClient } from "@tanstack/react-query";
import { expenseKeys } from "../queries/expenseKeys";
import { budgetKeys } from "@/features/budget/queries/budgetKeys";
import * as expenseApi from "../api/expense";
import { ICreateExpensePayload } from "../types/expense";

export function useCreateExpense() {
  const queryClient = useQueryClient();

  const {
    mutate: createExpense,
    isPending: isCreatingExpense,
    error: createExpenseError,
    isSuccess,
  } = useMutation({
    mutationFn: (payload: ICreateExpensePayload) =>
      expenseApi.createExpense(payload),
    onSuccess: () => {
      // Refresh expenses list & budget summary after adding an expense
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      queryClient.invalidateQueries({ queryKey: budgetKeys.all });
    },
  });

  return {
    createExpense,
    isCreatingExpense,
    createExpenseError,
    isSuccess,
  };
}
