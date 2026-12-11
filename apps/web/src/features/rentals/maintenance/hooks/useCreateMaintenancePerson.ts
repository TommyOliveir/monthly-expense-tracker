import { useMutation, useQueryClient } from "@tanstack/react-query";
import { maintenanceKeys } from "../queries/maintenanceKeys";
import * as maintenanceApi from "../api/maintenance";
import type { IMaintenancePersonPayload } from "../types/maintenance";

export function useCreateMaintenancePerson() {
  const queryClient = useQueryClient();

  const { mutate: createPerson, isPending: isCreatingPerson } = useMutation({
    mutationFn: (payload: IMaintenancePersonPayload) =>
      maintenanceApi.createMaintenancePerson(payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: maintenanceKeys.people() }),
  });

  return { createPerson, isCreatingPerson };
}
