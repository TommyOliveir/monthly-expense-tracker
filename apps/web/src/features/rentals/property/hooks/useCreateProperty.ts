import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "../queries/propertyKeys";
import * as propertyApi from "../api/property";
import type { IPropertyPayload } from "../types/property";

export function useCreateProperty() {
  const queryClient = useQueryClient();

  const { mutate: createProperty, isPending: isCreatingProperty } = useMutation(
    {
      mutationFn: (payload: IPropertyPayload) =>
        propertyApi.createProperty(payload),
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: propertyKeys.lists() }),
    },
  );

  return { createProperty, isCreatingProperty };
}
