import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "@/features/property/queries/propertyKeys";
import { tenantKeys } from "@/features/tenant/queries/tenantKeys";
import * as bookingApi from "../api/booking";
import type { IUpdateLeasePayload } from "../types/booking";

interface IUpdateLeaseVariables {
  id: string;
  payload: IUpdateLeasePayload;
}

export function useUpdateLease() {
  const queryClient = useQueryClient();

  const { mutate: updateLease, isPending: isUpdatingLease } = useMutation({
    mutationFn: ({ id, payload }: IUpdateLeaseVariables) =>
      bookingApi.updateLease(id, payload),
    onSuccess: () =>
      // Bookings show on the tenant and decide whether a unit is occupied.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: tenantKeys.all }),
        queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
      ]),
  });

  return { updateLease, isUpdatingLease };
}
