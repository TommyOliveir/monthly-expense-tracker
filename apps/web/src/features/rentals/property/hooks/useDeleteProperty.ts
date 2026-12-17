import { useMutation, useQueryClient } from "@tanstack/react-query";
import { removeQueryWhenUnwatched } from "@/features/rentals/shared/lib/removeQueryWhenUnwatched";
import { maintenanceKeys } from "@/features/rentals/maintenance/queries/maintenanceKeys";
import { propertyKeys } from "../queries/propertyKeys";
import * as propertyApi from "../api/property";

export function useDeleteProperty() {
  const queryClient = useQueryClient();

  const { mutate: deleteProperty, isPending: isDeletingProperty } = useMutation(
    {
      mutationFn: (id: string) => propertyApi.deleteProperty(id),
      onSuccess: (_result, id) => {
        removeQueryWhenUnwatched(queryClient, propertyKeys.detail(id));
        // Its units' repairs are deleted with it (refreshed in the
        // background).
        void queryClient.invalidateQueries({ queryKey: maintenanceKeys.all });
        return queryClient.invalidateQueries({
          queryKey: propertyKeys.lists(),
        });
      },
    },
  );

  return { deleteProperty, isDeletingProperty };
}
