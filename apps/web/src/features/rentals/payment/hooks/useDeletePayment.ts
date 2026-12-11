import { useMutation, useQueryClient } from "@tanstack/react-query";
import { dashboardKeys } from "@/features/rentals/dashboard/queries/dashboardKeys";
import { utilityKeys } from "@/features/rentals/utility/queries/utilityKeys";
import { chargeKeys } from "../queries/chargeKeys";
import * as paymentApi from "../api/payment";

export function useDeletePayment() {
  const queryClient = useQueryClient();

  const { mutate: deletePayment, isPending: isDeletingPayment } = useMutation({
    mutationFn: (id: string) => paymentApi.deletePayment(id),
    onSuccess: () =>
      // The dashboard adds up what is paid and owed; its due panel can
      // change both while it is on screen.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
        // A utility bill's status shows on the Utilities page.
        queryClient.invalidateQueries({ queryKey: utilityKeys.all }),
      ]),
  });

  return { deletePayment, isDeletingPayment };
}
