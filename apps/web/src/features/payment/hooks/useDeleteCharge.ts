import { useMutation, useQueryClient } from "@tanstack/react-query";
import { chargeKeys } from "../queries/chargeKeys";
import * as paymentApi from "../api/payment";

export function useDeleteCharge() {
  const queryClient = useQueryClient();

  const { mutate: deleteCharge, isPending: isDeletingCharge } = useMutation({
    mutationFn: (id: string) => paymentApi.deleteCharge(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
  });

  return { deleteCharge, isDeletingCharge };
}
