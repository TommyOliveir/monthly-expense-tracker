import { useMutation, useQueryClient } from "@tanstack/react-query";
import { dashboardKeys } from "@/features/rentals/dashboard/queries/dashboardKeys";
import { chargeKeys } from "@/features/rentals/payment/queries/chargeKeys";
import { utilityKeys } from "../queries/utilityKeys";
import * as utilityApi from "../api/utility";

export function useDeleteMeterReading() {
  const queryClient = useQueryClient();

  const { mutate: deleteMeterReading, isPending: isDeletingMeterReading } =
    useMutation({
      mutationFn: (id: string) => utilityApi.deleteMeterReading(id),
      onSuccess: () =>
        // Its bill goes with it.
        Promise.all([
          queryClient.invalidateQueries({ queryKey: utilityKeys.all }),
          queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
          queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
        ]),
    });

  return { deleteMeterReading, isDeletingMeterReading };
}
