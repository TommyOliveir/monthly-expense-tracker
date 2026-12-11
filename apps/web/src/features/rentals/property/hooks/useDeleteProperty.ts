import { useMutation, useQueryClient } from "@tanstack/react-query";
import { removeQueryWhenUnwatched } from "@/features/rentals/shared/lib/removeQueryWhenUnwatched";
import { propertyKeys } from "../queries/propertyKeys";
import * as propertyApi from "../api/property";

export function useDeleteProperty() {
  const queryClient = useQueryClient();

  const { mutate: deleteProperty, isPending: isDeletingProperty } = useMutation(
    {
      mutationFn: (id: string) => propertyApi.deleteProperty(id),
      onSuccess: (_result, id) => {
        removeQueryWhenUnwatched(queryClient, propertyKeys.detail(id));
        return queryClient.invalidateQueries({
          queryKey: propertyKeys.lists(),
        });
      },
    },
  );

  return { deleteProperty, isDeletingProperty };
}
