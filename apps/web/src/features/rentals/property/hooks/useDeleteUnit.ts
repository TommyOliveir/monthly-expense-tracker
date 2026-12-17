import { useMutation, useQueryClient } from "@tanstack/react-query";
import { maintenanceKeys } from "@/features/rentals/maintenance/queries/maintenanceKeys";
import { propertyKeys } from "../queries/propertyKeys";
import * as propertyApi from "../api/property";

export function useDeleteUnit() {
  const queryClient = useQueryClient();

  const { mutate: deleteUnit, isPending: isDeletingUnit } = useMutation({
    mutationFn: (id: string) => propertyApi.deleteUnit(id),
    onSuccess: () => {
      // The unit's repairs are deleted with it (refreshed in the background).
      void queryClient.invalidateQueries({ queryKey: maintenanceKeys.all });
      return queryClient.invalidateQueries({ queryKey: propertyKeys.all });
    },
  });

  return { deleteUnit, isDeletingUnit };
}
