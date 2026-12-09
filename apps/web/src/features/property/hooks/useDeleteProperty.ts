import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "../queries/propertyKeys";
import * as propertyApi from "../api/property";

export function useDeleteProperty() {
  const queryClient = useQueryClient();

  const { mutate: deleteProperty, isPending: isDeletingProperty } = useMutation(
    {
      mutationFn: (id: string) => propertyApi.deleteProperty(id),
      onSuccess: (_result, id) => {
        // The detail would only 404 now, so drop it instead of refetching.
        queryClient.removeQueries({ queryKey: propertyKeys.detail(id) });
        return queryClient.invalidateQueries({
          queryKey: propertyKeys.lists(),
        });
      },
    },
  );

  return { deleteProperty, isDeletingProperty };
}
