import { useQuery } from "@tanstack/react-query";
import { propertyKeys } from "../queries/propertyKeys";
import * as propertyApi from "../api/property";

export function useProperties() {
  const {
    data: properties = [],
    isPending: isPropertiesLoading,
    error: propertiesError,
    refetch: refetchProperties,
  } = useQuery({
    queryKey: propertyKeys.lists(),
    queryFn: () => propertyApi.fetchProperties(),
  });

  return {
    properties,
    isPropertiesLoading,
    propertiesError,
    refetchProperties,
  };
}
