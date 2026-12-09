import { useMutation, useQueryClient } from "@tanstack/react-query";
import { chargeKeys } from "../queries/chargeKeys";
import * as paymentApi from "../api/payment";
import type { IChargePayload } from "../types/payment";

export function useCreateCharge() {
  const queryClient = useQueryClient();

  const { mutate: createCharge, isPending: isCreatingCharge } = useMutation({
    mutationFn: (payload: IChargePayload) => paymentApi.createCharge(payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
  });

  return { createCharge, isCreatingCharge };
}
