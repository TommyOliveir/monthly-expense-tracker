import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tenantKeys } from "../queries/tenantKeys";
import * as tenantApi from "../api/tenant";

interface IDeleteEmergencyContactVariables {
  id: string;
  tenantId: string;
}

export function useDeleteEmergencyContact() {
  const queryClient = useQueryClient();

  const { mutate: deleteEmergencyContact, isPending: isDeletingContact } =
    useMutation({
      mutationFn: ({ id }: IDeleteEmergencyContactVariables) =>
        tenantApi.deleteEmergencyContact(id),
      onSuccess: (_result, { tenantId }) =>
        queryClient.invalidateQueries({
          queryKey: tenantKeys.detail(tenantId),
        }),
    });

  return { deleteEmergencyContact, isDeletingContact };
}
