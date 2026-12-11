import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "../queries/propertyKeys";
import * as propertyApi from "../api/property";
import type { IUnitPayload } from "../types/property";

interface IUpdateUnitVariables {
  id: string;
  payload: IUnitPayload;
}

export function useUpdateUnit() {
  const queryClient = useQueryClient();

  const { mutate: updateUnit, isPending: isUpdatingUnit } = useMutation({
    mutationFn: ({ id, payload }: IUpdateUnitVariables) =>
      propertyApi.updateUnit(id, payload),
    // Units are embedded in both the list and the detail.
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
  });

  return { updateUnit, isUpdatingUnit };
}
