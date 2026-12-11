import { useMutation, useQueryClient } from "@tanstack/react-query";
import { dashboardKeys } from "@/features/rentals/dashboard/queries/dashboardKeys";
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
      // The dashboard adds up what is paid and owed; its due panel can
      // change both while it is on screen.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]),
  });

  return { updateCharge, isUpdatingCharge };
}
