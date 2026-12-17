import { useMutation, useQueryClient } from "@tanstack/react-query";
import { dashboardKeys } from "@/features/rentals/dashboard/queries/dashboardKeys";
import { maintenanceKeys } from "@/features/rentals/maintenance/queries/maintenanceKeys";
import { chargeKeys } from "../queries/chargeKeys";
import * as paymentApi from "../api/payment";

export function useDeleteCharge() {
  const queryClient = useQueryClient();

  const { mutate: deleteCharge, isPending: isDeletingCharge } = useMutation({
    mutationFn: (id: string) => paymentApi.deleteCharge(id),
    onSuccess: () => {
      // Deleting a repair's bill lets the repair be billed again (refreshed
      // in the background).
      void queryClient.invalidateQueries({ queryKey: maintenanceKeys.all });
      // The dashboard adds up what is paid and owed; its due panel can
      // change both while it is on screen.
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]);
    },
  });

  return { deleteCharge, isDeletingCharge };
}
