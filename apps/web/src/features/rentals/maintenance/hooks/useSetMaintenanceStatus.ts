import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "@/features/rentals/property/queries/propertyKeys";
import { maintenanceKeys } from "../queries/maintenanceKeys";
import * as maintenanceApi from "../api/maintenance";
import type { IMaintenanceStatusPayload } from "../types/maintenance";

interface ISetStatusVariables {
  id: string;
  payload: IMaintenanceStatusPayload;
}

export function useSetMaintenanceStatus() {
  const queryClient = useQueryClient();

  const { mutate: setRequestStatus, isPending: isSettingRequestStatus } =
    useMutation({
      mutationFn: ({ id, payload }: ISetStatusVariables) =>
        maintenanceApi.setMaintenanceStatus(id, payload),
      onSuccess: () =>
        // Open repairs show on each unit and on each person in the directory.
        Promise.all([
          queryClient.invalidateQueries({ queryKey: maintenanceKeys.all }),
          queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
        ]),
    });

  return { setRequestStatus, isSettingRequestStatus };
}
