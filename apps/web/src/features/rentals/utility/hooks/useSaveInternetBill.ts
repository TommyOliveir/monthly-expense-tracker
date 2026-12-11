import { useMutation, useQueryClient } from "@tanstack/react-query";
import { dashboardKeys } from "@/features/rentals/dashboard/queries/dashboardKeys";
import { chargeKeys } from "@/features/rentals/payment/queries/chargeKeys";
import { utilityKeys } from "../queries/utilityKeys";
import * as utilityApi from "../api/utility";
import type { IInternetBillPayload } from "../types/utility";

export function useSaveInternetBill() {
  const queryClient = useQueryClient();

  const { mutate: saveInternetBill, isPending: isSavingInternetBill } =
    useMutation({
      mutationFn: (payload: IInternetBillPayload) =>
        utilityApi.saveInternetBill(payload),
      onSuccess: () =>
        // The charge shows on the tenant's charges, Payments and the dashboard.
        Promise.all([
          queryClient.invalidateQueries({ queryKey: utilityKeys.all }),
          queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
          queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
        ]),
    });

  return { saveInternetBill, isSavingInternetBill };
}
