import { useQuery } from "@tanstack/react-query";
import { propertyKeys } from "../queries/propertyKeys";
import * as propertyApi from "../api/property";

interface IUsePropertiesOptions {
  // The nav menu waits for sign-in.
  enabled?: boolean;
}

export function useProperties({ enabled = true }: IUsePropertiesOptions = {}) {
  const {
    data: properties = [],
    isPending: isPropertiesLoading,
    error: propertiesError,
    refetch: refetchProperties,
  } = useQuery({
    queryKey: propertyKeys.lists(),
    queryFn: () => propertyApi.fetchProperties(),
    enabled,
  });

  return {
    properties,
    isPropertiesLoading,
    propertiesError,
    refetchProperties,
  };
}
