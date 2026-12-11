import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "../queries/propertyKeys";
import * as propertyApi from "../api/property";
import type { IPropertyPayload } from "../types/property";

interface IUpdatePropertyVariables {
  id: string;
  payload: IPropertyPayload;
}

export function useUpdateProperty() {
  const queryClient = useQueryClient();

  const { mutate: updateProperty, isPending: isUpdatingProperty } = useMutation(
    {
      mutationFn: ({ id, payload }: IUpdatePropertyVariables) =>
        propertyApi.updateProperty(id, payload),
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
    },
  );

  return { updateProperty, isUpdatingProperty };
}
