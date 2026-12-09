import { useMutation, useQueryClient } from "@tanstack/react-query";
import { chargeKeys } from "../queries/chargeKeys";
import * as paymentApi from "../api/payment";

export function useDeletePayment() {
  const queryClient = useQueryClient();

  const { mutate: deletePayment, isPending: isDeletingPayment } = useMutation({
    mutationFn: (id: string) => paymentApi.deletePayment(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
  });

  return { deletePayment, isDeletingPayment };
}
