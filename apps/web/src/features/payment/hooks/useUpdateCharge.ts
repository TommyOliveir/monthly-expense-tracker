import { useMutation, useQueryClient } from "@tanstack/react-query";
import { chargeKeys } from "../queries/chargeKeys";
import * as paymentApi from "../api/payment";
import type { IUpdateChargePayload } from "../types/payment";

interface IUpdateChargeVariables {
  id: string;
  payload: IUpdateChargePayload;
}

export function useUpdateCharge() {
  const queryClient = useQueryClient();

  const { mutate: updateCharge, isPending: isUpdatingCharge } = useMutation({
    mutationFn: ({ id, payload }: IUpdateChargeVariables) =>
      paymentApi.updateCharge(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
  });

  return { updateCharge, isUpdatingCharge };
}
