import { useMutation, useQueryClient } from "@tanstack/react-query";
import { dashboardKeys } from "@/features/rentals/dashboard/queries/dashboardKeys";
import { chargeKeys } from "@/features/rentals/payment/queries/chargeKeys";
import { utilityKeys } from "../queries/utilityKeys";
import * as utilityApi from "../api/utility";
import type { IMeterReadingPayload } from "../types/utility";

export function useSaveMeterReading() {
  const queryClient = useQueryClient();

  const { mutate: saveMeterReading, isPending: isSavingMeterReading } =
    useMutation({
      mutationFn: (payload: IMeterReadingPayload) =>
        utilityApi.saveMeterReading(payload),
      onSuccess: () =>
        // The bill shows on the tenant's charges, Payments and the dashboard.
        Promise.all([
          queryClient.invalidateQueries({ queryKey: utilityKeys.all }),
          queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
          queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
        ]),
    });

  return { saveMeterReading, isSavingMeterReading };
}
