import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "@/features/property/queries/propertyKeys";
import { tenantKeys } from "@/features/tenant/queries/tenantKeys";
import * as bookingApi from "../api/booking";

export function useDeleteLease() {
  const queryClient = useQueryClient();

  const { mutate: deleteLease, isPending: isDeletingLease } = useMutation({
    mutationFn: (id: string) => bookingApi.deleteLease(id),
    onSuccess: () =>
      // Bookings show on the tenant and decide whether a unit is occupied.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: tenantKeys.all }),
        queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
      ]),
  });

  return { deleteLease, isDeletingLease };
}
