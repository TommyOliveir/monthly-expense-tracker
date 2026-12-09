import { useMutation, useQueryClient } from "@tanstack/react-query";
import { dashboardKeys } from "@/features/dashboard/queries/dashboardKeys";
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
      ]),
  });

  return { deletePayment, isDeletingPayment };
}
