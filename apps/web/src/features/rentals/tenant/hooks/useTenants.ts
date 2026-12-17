import { useQuery } from "@tanstack/react-query";
import type { TenantType } from "@/features/rentals/shared/types/booking";
import { tenantKeys } from "../queries/tenantKeys";
import * as tenantApi from "../api/tenant";

interface IUseTenantsOptions {
  // The nav menu waits for sign-in.
  enabled?: boolean;
}

/** Tenants or guests; everyone when no type is given. */
export function useTenants(
  type?: TenantType,
  { enabled = true }: IUseTenantsOptions = {},
) {
  const {
    data: tenants = [],
    isPending: isTenantsLoading,
    error: tenantsError,
    refetch: refetchTenants,
  } = useQuery({
    queryKey: tenantKeys.list(type),
    queryFn: () => tenantApi.fetchTenants(type),
    enabled,
  });

  return { tenants, isTenantsLoading, tenantsError, refetchTenants };
}
