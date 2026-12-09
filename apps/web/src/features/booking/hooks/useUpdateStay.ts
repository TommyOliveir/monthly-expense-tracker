import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "@/features/property/queries/propertyKeys";
import { tenantKeys } from "@/features/tenant/queries/tenantKeys";
import * as bookingApi from "../api/booking";
import type { IUpdateStayPayload } from "../types/booking";

interface IUpdateStayVariables {
  id: string;
  payload: IUpdateStayPayload;
}

export function useUpdateStay() {
  const queryClient = useQueryClient();

  const { mutate: updateStay, isPending: isUpdatingStay } = useMutation({
    mutationFn: ({ id, payload }: IUpdateStayVariables) =>
      bookingApi.updateStay(id, payload),
    onSuccess: () =>
      // Bookings show on the tenant and decide whether a unit is occupied.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: tenantKeys.all }),
        queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
      ]),
  });

  return { updateStay, isUpdatingStay };
}
