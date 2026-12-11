import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "@/features/rentals/property/queries/propertyKeys";
import { maintenanceKeys } from "../queries/maintenanceKeys";
import * as maintenanceApi from "../api/maintenance";
import type { IMaintenanceRequestPayload } from "../types/maintenance";

export function useCreateMaintenanceRequest() {
  const queryClient = useQueryClient();

  const { mutate: createRequest, isPending: isCreatingRequest } = useMutation({
    mutationFn: (payload: IMaintenanceRequestPayload) =>
      maintenanceApi.createMaintenanceRequest(payload),
    onSuccess: () =>
      // Open repairs show on each unit and on each person in the directory.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: maintenanceKeys.all }),
        queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
      ]),
  });

  return { createRequest, isCreatingRequest };
}
