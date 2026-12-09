import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tenantKeys } from "../queries/tenantKeys";
import * as tenantApi from "../api/tenant";
import type { ITenantPayload } from "../types/tenant";

export function useCreateTenant() {
  const queryClient = useQueryClient();

  const { mutate: createTenant, isPending: isCreatingTenant } = useMutation({
    mutationFn: (payload: ITenantPayload) => tenantApi.createTenant(payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: tenantKeys.lists() }),
  });

  return { createTenant, isCreatingTenant };
}
