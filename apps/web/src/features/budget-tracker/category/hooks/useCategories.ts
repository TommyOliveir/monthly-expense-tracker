import { useQuery } from "@tanstack/react-query";
import { categoryKeys } from "../queries/categoryKeys";
import * as categoryApi from "../api/category";

export function useCategories() {
  const {
    data: categories = [],
    isPending: isCategoriesLoading,
    error: categoriesError,
    refetch: refetchCategories,
  } = useQuery({
    queryKey: categoryKeys.lists(),
    queryFn: () => categoryApi.fetchCategories(),
  });

  return {
    categories,
    isCategoriesLoading,
    categoriesError,
    refetchCategories,
  };
}
