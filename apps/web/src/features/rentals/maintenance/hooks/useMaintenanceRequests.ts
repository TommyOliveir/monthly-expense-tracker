import { useQuery } from "@tanstack/react-query";
import { maintenanceKeys } from "../queries/maintenanceKeys";
import * as maintenanceApi from "../api/maintenance";

export function useMaintenanceRequests() {
  const {
    data: requests = [],
    isPending: isRequestsLoading,
    error: requestsError,
    refetch: refetchRequests,
  } = useQuery({
    queryKey: maintenanceKeys.requests(),
    queryFn: () => maintenanceApi.fetchMaintenanceRequests(),
  });

  return { requests, isRequestsLoading, requestsError, refetchRequests };
}
