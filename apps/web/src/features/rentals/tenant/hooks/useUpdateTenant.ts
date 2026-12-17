import { useMutation, useQueryClient } from "@tanstack/react-query";
import { maintenanceKeys } from "@/features/rentals/maintenance/queries/maintenanceKeys";
import { chargeKeys } from "@/features/rentals/payment/queries/chargeKeys";
import { propertyKeys } from "@/features/rentals/property/queries/propertyKeys";
import { tenantKeys } from "../queries/tenantKeys";
import * as tenantApi from "../api/tenant";
import type { ITenantPayload } from "../types/tenant";

interface IUpdateTenantVariables {
  id: string;
  payload: ITenantPayload;
}

export function useUpdateTenant() {
  const queryClient = useQueryClient();

  const { mutate: updateTenant, isPending: isUpdatingTenant } = useMutation({
    mutationFn: ({ id, payload }: IUpdateTenantVariables) =>
      tenantApi.updateTenant(id, payload),
    onSuccess: () => {
      // The name also shows on units, charges and repairs; those refresh in
      // the background so the dialog doesn't wait for them.
      void queryClient.invalidateQueries({ queryKey: propertyKeys.all });
      void queryClient.invalidateQueries({ queryKey: chargeKeys.all });
      void queryClient.invalidateQueries({ queryKey: maintenanceKeys.all });
      return queryClient.invalidateQueries({ queryKey: tenantKeys.all });
    },
  });

  return { updateTenant, isUpdatingTenant };
}
