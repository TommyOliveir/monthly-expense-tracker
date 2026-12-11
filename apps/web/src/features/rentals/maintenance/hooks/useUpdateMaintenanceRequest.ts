import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "@/features/rentals/property/queries/propertyKeys";
import { maintenanceKeys } from "../queries/maintenanceKeys";
import * as maintenanceApi from "../api/maintenance";
import type { IUpdateMaintenanceRequestPayload } from "../types/maintenance";

interface IUpdateRequestVariables {
  id: string;
  payload: IUpdateMaintenanceRequestPayload;
}

export function useUpdateMaintenanceRequest() {
  const queryClient = useQueryClient();

  const { mutate: updateRequest, isPending: isUpdatingRequest } = useMutation({
    mutationFn: ({ id, payload }: IUpdateRequestVariables) =>
      maintenanceApi.updateMaintenanceRequest(id, payload),
    onSuccess: () =>
      // Open repairs show on each unit and on each person in the directory.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: maintenanceKeys.all }),
        queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
      ]),
  });

  return { updateRequest, isUpdatingRequest };
}
