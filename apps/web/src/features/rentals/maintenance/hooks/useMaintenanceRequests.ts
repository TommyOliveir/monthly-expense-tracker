import { useQuery } from "@tanstack/react-query";
import { maintenanceKeys } from "../queries/maintenanceKeys";
import * as maintenanceApi from "../api/maintenance";

interface IUseMaintenanceRequestsOptions {
  // The nav menu waits for sign-in.
  enabled?: boolean;
}

export function useMaintenanceRequests({
  enabled = true,
}: IUseMaintenanceRequestsOptions = {}) {
  const {
    data: requests = [],
    isPending: isRequestsLoading,
    error: requestsError,
    refetch: refetchRequests,
  } = useQuery({
    queryKey: maintenanceKeys.requests(),
    queryFn: () => maintenanceApi.fetchMaintenanceRequests(),
    enabled,
  });

  return { requests, isRequestsLoading, requestsError, refetchRequests };
}
