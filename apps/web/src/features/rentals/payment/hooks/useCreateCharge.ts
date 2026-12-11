import { useMutation, useQueryClient } from "@tanstack/react-query";
import { dashboardKeys } from "@/features/rentals/dashboard/queries/dashboardKeys";
import { chargeKeys } from "../queries/chargeKeys";
import * as paymentApi from "../api/payment";
import type { IChargePayload } from "../types/payment";

export function useCreateCharge() {
  const queryClient = useQueryClient();

  const { mutate: createCharge, isPending: isCreatingCharge } = useMutation({
    mutationFn: (payload: IChargePayload) => paymentApi.createCharge(payload),
    onSuccess: () =>
      // The dashboard adds up what is paid and owed; its due panel can
      // change both while it is on screen.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]),
  });

  return { createCharge, isCreatingCharge };
}
