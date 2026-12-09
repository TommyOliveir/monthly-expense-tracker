import { useMutation, useQueryClient } from "@tanstack/react-query";
import { maintenanceKeys } from "../queries/maintenanceKeys";
import * as maintenanceApi from "../api/maintenance";

export function useDeleteMaintenancePerson() {
  const queryClient = useQueryClient();

  const { mutate: deletePerson, isPending: isDeletingPerson } = useMutation({
    mutationFn: (id: string) => maintenanceApi.deleteMaintenancePerson(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: maintenanceKeys.people() }),
  });

  return { deletePerson, isDeletingPerson };
}
