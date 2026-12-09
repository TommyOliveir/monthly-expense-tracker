import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "@/features/property/queries/propertyKeys";
import { tenantKeys } from "@/features/tenant/queries/tenantKeys";
import * as bookingApi from "../api/booking";

export function useDeleteStay() {
  const queryClient = useQueryClient();

  const { mutate: deleteStay, isPending: isDeletingStay } = useMutation({
    mutationFn: (id: string) => bookingApi.deleteStay(id),
    onSuccess: () =>
      // Bookings show on the tenant and decide whether a unit is occupied.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: tenantKeys.all }),
        queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
      ]),
  });

  return { deleteStay, isDeletingStay };
}
