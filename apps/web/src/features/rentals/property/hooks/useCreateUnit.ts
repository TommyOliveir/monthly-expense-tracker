import { useMutation, useQueryClient } from "@tanstack/react-query";
import { propertyKeys } from "../queries/propertyKeys";
import * as propertyApi from "../api/property";
import type { IUnitPayload } from "../types/property";

interface ICreateUnitVariables {
  propertyId: string;
  payload: IUnitPayload;
}

export function useCreateUnit() {
  const queryClient = useQueryClient();

  const { mutate: createUnit, isPending: isCreatingUnit } = useMutation({
    mutationFn: ({ propertyId, payload }: ICreateUnitVariables) =>
      propertyApi.createUnit(propertyId, payload),
    // Units are embedded in both the list and the detail.
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: propertyKeys.all }),
  });

  return { createUnit, isCreatingUnit };
}
