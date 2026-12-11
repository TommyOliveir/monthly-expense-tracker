import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tenantKeys } from "../queries/tenantKeys";
import * as tenantApi from "../api/tenant";
import type { ITenantPayload } from "../types/tenant";

interface IUpdateTenantVariables {
  id: string;
  payload: ITenantPayload;
}

export function useUpdateTenant() {
  const queryClient = useQueryClient();

  const { mutate: updateTenant, isPending: isUpdatingTenant } = useMutation({
    mutationFn: ({ id, payload }: IUpdateTenantVariables) =>
      tenantApi.updateTenant(id, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: tenantKeys.all }),
  });

  return { updateTenant, isUpdatingTenant };
}
