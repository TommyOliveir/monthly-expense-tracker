import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tenantKeys } from "../queries/tenantKeys";
import * as tenantApi from "../api/tenant";
import type { IEmergencyContactPayload } from "../types/tenant";

interface ICreateEmergencyContactVariables {
  tenantId: string;
  payload: IEmergencyContactPayload;
}

export function useCreateEmergencyContact() {
  const queryClient = useQueryClient();

  const { mutate: createEmergencyContact, isPending: isCreatingContact } =
    useMutation({
      mutationFn: ({ tenantId, payload }: ICreateEmergencyContactVariables) =>
        tenantApi.createEmergencyContact(tenantId, payload),
      onSuccess: (_contact, { tenantId }) =>
        queryClient.invalidateQueries({
          queryKey: tenantKeys.detail(tenantId),
        }),
    });

  return { createEmergencyContact, isCreatingContact };
}
