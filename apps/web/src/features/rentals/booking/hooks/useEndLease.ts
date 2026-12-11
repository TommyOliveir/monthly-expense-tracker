import { useMutation, useQueryClient } from "@tanstack/react-query";
import { chargeKeys } from "@/features/rentals/payment/queries/chargeKeys";
import { propertyKeys } from "@/features/rentals/property/queries/propertyKeys";
import { tenantKeys } from "@/features/rentals/tenant/queries/tenantKeys";
import * as bookingApi from "../api/booking";
import type { IEndLeasePayload } from "../types/booking";

interface IEndLeaseVariables {
  id: string;
  payload: IEndLeasePayload;
}

export function useEndLease() {
  const queryClient = useQueryClient();

  const { mutate: endLease, isPending: isEndingLease } = useMutation({
    mutationFn: ({ id, payload }: IEndLeaseVariables) =>
      bookingApi.endLease(id, payload),
    onSuccess: () =>
      // Bookings show on the tenant, decide whether a unit is occupied and set
      // what the tenant owes.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: tenantKeys.all }),
        queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
        queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
      ]),
  });

  return { endLease, isEndingLease };
}
