import { useMutation, useQueryClient } from "@tanstack/react-query";
import { attachmentKeys } from "../queries/attachmentKeys";
import * as attachmentApi from "../api/attachments";

export function useDeleteAttachment() {
  const queryClient = useQueryClient();

  const { mutate: deleteAttachment, isPending: isDeletingAttachment } =
    useMutation({
      mutationFn: (id: string) => attachmentApi.deleteAttachment(id),
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: attachmentKeys.lists() }),
    });

  return { deleteAttachment, isDeletingAttachment };
}
