import { useMutation, useQueryClient } from "@tanstack/react-query";
import { removeQueryWhenUnwatched } from "@/features/rentals/shared/lib/removeQueryWhenUnwatched";
import { tenantKeys } from "../queries/tenantKeys";
import * as tenantApi from "../api/tenant";

export function useDeleteTenant() {
  const queryClient = useQueryClient();

  const { mutate: deleteTenant, isPending: isDeletingTenant } = useMutation({
    mutationFn: (id: string) => tenantApi.deleteTenant(id),
    onSuccess: (_result, id) => {
      removeQueryWhenUnwatched(queryClient, tenantKeys.detail(id));
      return queryClient.invalidateQueries({ queryKey: tenantKeys.lists() });
    },
  });

  return { deleteTenant, isDeletingTenant };
}
