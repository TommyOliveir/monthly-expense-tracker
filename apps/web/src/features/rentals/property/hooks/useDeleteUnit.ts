import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "../queries/propertyKeys";
import * as propertyApi from "../api/property";

export function useDeleteUnit() {
  const queryClient = useQueryClient();

  const { mutate: deleteUnit, isPending: isDeletingUnit } = useMutation({
    mutationFn: (id: string) => propertyApi.deleteUnit(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
  });

  return { deleteUnit, isDeletingUnit };
}
