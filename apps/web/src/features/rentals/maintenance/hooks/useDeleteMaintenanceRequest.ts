import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "@/features/rentals/property/queries/propertyKeys";
import { maintenanceKeys } from "../queries/maintenanceKeys";
import * as maintenanceApi from "../api/maintenance";

export function useDeleteMaintenanceRequest() {
  const queryClient = useQueryClient();

  const { mutate: deleteRequest, isPending: isDeletingRequest } = useMutation({
    mutationFn: (id: string) => maintenanceApi.deleteMaintenanceRequest(id),
    onSuccess: () =>
      // Open repairs show on each unit and on each person in the directory.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: maintenanceKeys.all }),
        queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
      ]),
  });

  return { deleteRequest, isDeletingRequest };
}
