import { useMutation, useQueryClient } from "@tanstack/react-query";
import { maintenanceKeys } from "@/features/rentals/maintenance/queries/maintenanceKeys";
import { chargeKeys } from "@/features/rentals/payment/queries/chargeKeys";
import { tenantKeys } from "@/features/rentals/tenant/queries/tenantKeys";
import { propertyKeys } from "../queries/propertyKeys";
import * as propertyApi from "../api/property";
import type { IUnitPayload } from "../types/property";

interface IUpdateUnitVariables {
  id: string;
  payload: IUnitPayload;
}

export function useUpdateUnit() {
  const queryClient = useQueryClient();

  const { mutate: updateUnit, isPending: isUpdatingUnit } = useMutation({
    mutationFn: ({ id, payload }: IUpdateUnitVariables) =>
      propertyApi.updateUnit(id, payload),
    // Units are embedded in both the list and the detail.
    onSuccess: () => {
      // The label also shows on tenants, charges and repairs; those refresh
      // in the background so the dialog doesn't wait for them.
      void queryClient.invalidateQueries({ queryKey: tenantKeys.all });
      void queryClient.invalidateQueries({ queryKey: chargeKeys.all });
      void queryClient.invalidateQueries({ queryKey: maintenanceKeys.all });
      return queryClient.invalidateQueries({ queryKey: propertyKeys.all });
    },
  });

  return { updateUnit, isUpdatingUnit };
}
