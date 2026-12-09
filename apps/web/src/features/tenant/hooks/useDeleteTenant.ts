import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tenantKeys } from "../queries/tenantKeys";
import * as tenantApi from "../api/tenant";

export function useDeleteTenant() {
  const queryClient = useQueryClient();

  const { mutate: deleteTenant, isPending: isDeletingTenant } = useMutation({
    mutationFn: (id: string) => tenantApi.deleteTenant(id),
    onSuccess: (_result, id) => {
      // The detail would only 404 now, so drop it instead of refetching.
      queryClient.removeQueries({ queryKey: tenantKeys.detail(id) });
      return queryClient.invalidateQueries({ queryKey: tenantKeys.lists() });
    },
  });

  return { deleteTenant, isDeletingTenant };
}
