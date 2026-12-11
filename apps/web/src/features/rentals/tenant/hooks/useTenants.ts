import { useQuery } from "@tanstack/react-query";
import type { TenantType } from "@/features/rentals/shared/types/booking";
import { tenantKeys } from "../queries/tenantKeys";
import * as tenantApi from "../api/tenant";

/** Tenants or guests; everyone when no type is given. */
export function useTenants(type?: TenantType) {
  const {
    data: tenants = [],
    isPending: isTenantsLoading,
    error: tenantsError,
    refetch: refetchTenants,
  } = useQuery({
    queryKey: tenantKeys.list(type),
    queryFn: () => tenantApi.fetchTenants(type),
  });

  return { tenants, isTenantsLoading, tenantsError, refetchTenants };
}
