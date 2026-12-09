import { useQuery } from "@tanstack/react-query";
import { tenantKeys } from "../queries/tenantKeys";
import * as tenantApi from "../api/tenant";

export function useTenant(id: string) {
  const {
    data: tenant,
    isPending: isTenantLoading,
    error: tenantError,
    refetch: refetchTenant,
  } = useQuery({
    queryKey: tenantKeys.detail(id),
    queryFn: () => tenantApi.fetchTenant(id),
  });

  return { tenant, isTenantLoading, tenantError, refetchTenant };
}
