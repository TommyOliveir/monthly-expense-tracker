import { useMutation, useQueryClient } from "@tanstack/react-query";
import { chargeKeys } from "@/features/rentals/payment/queries/chargeKeys";
import { maintenanceKeys } from "../queries/maintenanceKeys";
import * as maintenanceApi from "../api/maintenance";
import type { IBillMaintenancePayload } from "../types/maintenance";

interface IBillRequestVariables {
  id: string;
  payload: IBillMaintenancePayload;
}

export function useBillMaintenanceRequest() {
  const queryClient = useQueryClient();

  const { mutate: billRequest, isPending: isBillingRequest } = useMutation({
    mutationFn: ({ id, payload }: IBillRequestVariables) =>
      maintenanceApi.billMaintenanceRequest(id, payload),
    onSuccess: () =>
      // The bill shows on the tenant's charges and the payments page.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: maintenanceKeys.requests() }),
        queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
      ]),
  });

  return { billRequest, isBillingRequest };
}
