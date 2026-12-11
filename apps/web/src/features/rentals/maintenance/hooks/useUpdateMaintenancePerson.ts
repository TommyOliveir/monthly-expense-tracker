import { useMutation, useQueryClient } from "@tanstack/react-query";
import { maintenanceKeys } from "../queries/maintenanceKeys";
import * as maintenanceApi from "../api/maintenance";
import type { IUpdateMaintenancePersonPayload } from "../types/maintenance";

interface IUpdatePersonVariables {
  id: string;
  payload: IUpdateMaintenancePersonPayload;
}

export function useUpdateMaintenancePerson() {
  const queryClient = useQueryClient();

  const { mutate: updatePerson, isPending: isUpdatingPerson } = useMutation({
    mutationFn: ({ id, payload }: IUpdatePersonVariables) =>
      maintenanceApi.updateMaintenancePerson(id, payload),
    onSuccess: () =>
      // Requests show the assignee's name and phone.
      queryClient.invalidateQueries({ queryKey: maintenanceKeys.all }),
  });

  return { updatePerson, isUpdatingPerson };
}
