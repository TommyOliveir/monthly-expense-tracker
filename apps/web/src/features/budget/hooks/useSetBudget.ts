// src/hooks/useSetBudget.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ISetBudgetPayload } from "../types/budget";
import { budgetKeys } from "../queries/budgetKeys";
import * as budgetApi from "../api/budget";

export function useSetBudget() {
  const queryClient = useQueryClient();

  const {
    mutate: setBudget,
    mutateAsync: setBudgetAsync,
    isPending: isSettingBudget,
    error: setBudgetError,
    reset: resetSetBudget,
  } = useMutation({
    mutationFn: (payload: ISetBudgetPayload) => budgetApi.setBudget(payload),
    onSuccess: () => {
      // Invalidate all budget queries so the summary hook automatically re-fetches
      queryClient.invalidateQueries({ queryKey: budgetKeys.all });
    },
  });

  return {
    setBudget,
    setBudgetAsync,
    isSettingBudget,
    setBudgetError,
    resetSetBudget,
  };
}
