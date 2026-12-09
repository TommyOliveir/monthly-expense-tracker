import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "@/features/property/queries/propertyKeys";
import { tenantKeys } from "@/features/tenant/queries/tenantKeys";
import * as bookingApi from "../api/booking";
import type { ILeasePayload } from "../types/booking";

export function useCreateLease() {
  const queryClient = useQueryClient();

  const { mutate: createLease, isPending: isCreatingLease } = useMutation({
    mutationFn: (payload: ILeasePayload) => bookingApi.createLease(payload),
    onSuccess: () =>
      // Bookings show on the tenant and decide whether a unit is occupied.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: tenantKeys.all }),
        queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
      ]),
  });

  return { createLease, isCreatingLease };
}
