import { useMutation, useQueryClient } from "@tanstack/react-query";
import { dashboardKeys } from "@/features/rentals/dashboard/queries/dashboardKeys";
import { chargeKeys } from "@/features/rentals/payment/queries/chargeKeys";
import { utilityKeys } from "../queries/utilityKeys";
import * as utilityApi from "../api/utility";

export function useDeleteInternetBill() {
  const queryClient = useQueryClient();

  const { mutate: deleteInternetBill, isPending: isDeletingInternetBill } =
    useMutation({
      mutationFn: (id: string) => utilityApi.deleteInternetBill(id),
      onSuccess: () =>
        // Its charge goes with it.
        Promise.all([
          queryClient.invalidateQueries({ queryKey: utilityKeys.all }),
          queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
          queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
        ]),
    });

  return { deleteInternetBill, isDeletingInternetBill };
}
