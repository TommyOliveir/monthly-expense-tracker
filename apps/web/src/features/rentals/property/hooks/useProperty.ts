import { useQuery } from "@tanstack/react-query";
import { propertyKeys } from "../queries/propertyKeys";
import * as propertyApi from "../api/property";

export function useProperty(id: string) {
  const {
    data: property,
    isPending: isPropertyLoading,
    error: propertyError,
    refetch: refetchProperty,
  } = useQuery({
    queryKey: propertyKeys.detail(id),
    queryFn: () => propertyApi.fetchProperty(id),
  });

  return { property, isPropertyLoading, propertyError, refetchProperty };
}
