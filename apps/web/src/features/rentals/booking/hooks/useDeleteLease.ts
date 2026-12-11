import { useMutation, useQueryClient } from "@tanstack/react-query";
import { chargeKeys } from "@/features/rentals/payment/queries/chargeKeys";
import { propertyKeys } from "@/features/rentals/property/queries/propertyKeys";
import { tenantKeys } from "@/features/rentals/tenant/queries/tenantKeys";
import * as bookingApi from "../api/booking";

export function useDeleteLease() {
  const queryClient = useQueryClient();

  const { mutate: deleteLease, isPending: isDeletingLease } = useMutation({
    mutationFn: (id: string) => bookingApi.deleteLease(id),
    onSuccess: () =>
      // Bookings show on the tenant, decide whether a unit is occupied and set
      // what the tenant owes.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: tenantKeys.all }),
        queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
        queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
      ]),
  });

  return { deleteLease, isDeletingLease };
}
