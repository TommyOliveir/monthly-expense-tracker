import { useQuery } from "@tanstack/react-query";
import { maintenanceKeys } from "../queries/maintenanceKeys";
import * as maintenanceApi from "../api/maintenance";

export function useMaintenancePeople() {
  const {
    data: people = [],
    isPending: isPeopleLoading,
    error: peopleError,
    refetch: refetchPeople,
  } = useQuery({
    queryKey: maintenanceKeys.people(),
    queryFn: () => maintenanceApi.fetchMaintenancePeople(),
  });

  return { people, isPeopleLoading, peopleError, refetchPeople };
}
