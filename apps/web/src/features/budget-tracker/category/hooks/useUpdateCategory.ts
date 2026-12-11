import { useMutation, useQueryClient } from "@tanstack/react-query";
import { budgetKeys } from "@/features/budget-tracker/budget/queries/budgetKeys";
import { categoryKeys } from "../queries/categoryKeys";
import * as categoryApi from "../api/category";
import { IUpdateCategoryPayload } from "../types/category";

interface IUpdateCategoryParams {
  id: string;
  payload: IUpdateCategoryPayload;
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();

  const {
    mutate: updateCategory,
    mutateAsync: updateCategoryAsync,
    isPending: isUpdatingCategory,
    error: updateCategoryError,
    reset: resetUpdateCategory,
  } = useMutation({
    mutationFn: ({ id, payload }: IUpdateCategoryParams) =>
      categoryApi.updateCategory(id, payload),
    onSuccess: () => {
      // Invalidate the category list cache so the UI automatically updates
      queryClient.invalidateQueries({
        queryKey: categoryKeys.all,
      });
      // The budget summary embeds each expense's category (name, colour), so
      // it would keep showing the old values until its cache went stale.
      queryClient.invalidateQueries({ queryKey: budgetKeys.all });
    },
  });

  return {
    updateCategory,
    updateCategoryAsync,
    isUpdatingCategory,
    updateCategoryError,
    resetUpdateCategory,
  };
}
