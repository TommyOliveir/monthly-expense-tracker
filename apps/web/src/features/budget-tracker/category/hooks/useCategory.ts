import { useMutation, useQueryClient } from "@tanstack/react-query";
import { categoryKeys } from "../queries/categoryKeys";
import * as categoryApi from "../api/category";
import { ICreateCategoryPayload } from "../types/category";

export function useCreateCategory() {
  const queryClient = useQueryClient();

  const {
    mutate: createCategory,
    mutateAsync: createCategoryAsync,
    isPending: isCreatingCategory,
    error: createCategoryError,
    reset: resetCreateCategory,
  } = useMutation({
    mutationFn: (payload: ICreateCategoryPayload) =>
      categoryApi.createCategory(payload),
    onSuccess: () => {
      // Invalidate the category list cache so the UI automatically updates
      queryClient.invalidateQueries({
        queryKey: categoryKeys.all,
      });
    },
  });

  return {
    createCategory,
    createCategoryAsync,
    isCreatingCategory,
    createCategoryError,
    resetCreateCategory,
  };
}
