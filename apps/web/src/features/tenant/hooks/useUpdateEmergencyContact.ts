import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tenantKeys } from "../queries/tenantKeys";
import * as tenantApi from "../api/tenant";
import type { IEmergencyContactPayload } from "../types/tenant";

interface IUpdateEmergencyContactVariables {
  id: string;
  tenantId: string;
  payload: IEmergencyContactPayload;
}

export function useUpdateEmergencyContact() {
  const queryClient = useQueryClient();

  const { mutate: updateEmergencyContact, isPending: isUpdatingContact } =
    useMutation({
      mutationFn: ({ id, payload }: IUpdateEmergencyContactVariables) =>
        tenantApi.updateEmergencyContact(id, payload),
      onSuccess: (_contact, { tenantId }) =>
        queryClient.invalidateQueries({
          queryKey: tenantKeys.detail(tenantId),
        }),
    });

  return { updateEmergencyContact, isUpdatingContact };
}
