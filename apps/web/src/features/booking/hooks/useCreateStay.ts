import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "@/features/property/queries/propertyKeys";
import { tenantKeys } from "@/features/tenant/queries/tenantKeys";
import * as bookingApi from "../api/booking";
import type { IStayPayload } from "../types/booking";

export function useCreateStay() {
  const queryClient = useQueryClient();

  const { mutate: createStay, isPending: isCreatingStay } = useMutation({
    mutationFn: (payload: IStayPayload) => bookingApi.createStay(payload),
    onSuccess: () =>
      // Bookings show on the tenant and decide whether a unit is occupied.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: tenantKeys.all }),
        queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
      ]),
  });

  return { createStay, isCreatingStay };
}
