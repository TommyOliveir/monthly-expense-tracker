import { useQuery } from "@tanstack/react-query";
import { tenantKeys } from "../queries/tenantKeys";
import * as tenantApi from "../api/tenant";

export function useTenants() {
  const {
    data: tenants = [],
    isPending: isTenantsLoading,
    error: tenantsError,
    refetch: refetchTenants,
  } = useQuery({
    queryKey: tenantKeys.lists(),
    queryFn: () => tenantApi.fetchTenants(),
  });

  return { tenants, isTenantsLoading, tenantsError, refetchTenants };
}
