import { useMutation, useQueryClient } from "@tanstack/react-query";
import { maintenanceKeys } from "@/features/rentals/maintenance/queries/maintenanceKeys";
import { chargeKeys } from "@/features/rentals/payment/queries/chargeKeys";
import { tenantKeys } from "@/features/rentals/tenant/queries/tenantKeys";
import { propertyKeys } from "../queries/propertyKeys";
import * as propertyApi from "../api/property";
import type { IPropertyPayload } from "../types/property";

interface IUpdatePropertyVariables {
  id: string;
  payload: IPropertyPayload;
}

export function useUpdateProperty() {
  const queryClient = useQueryClient();

  const { mutate: updateProperty, isPending: isUpdatingProperty } = useMutation(
    {
      mutationFn: ({ id, payload }: IUpdatePropertyVariables) =>
        propertyApi.updateProperty(id, payload),
      onSuccess: () => {
        // The name also shows on tenants, charges and repairs; those refresh
        // in the background so the dialog doesn't wait for them.
        void queryClient.invalidateQueries({ queryKey: tenantKeys.all });
        void queryClient.invalidateQueries({ queryKey: chargeKeys.all });
        void queryClient.invalidateQueries({ queryKey: maintenanceKeys.all });
        return queryClient.invalidateQueries({ queryKey: propertyKeys.all });
      },
    },
  );

  return { updateProperty, isUpdatingProperty };
}
