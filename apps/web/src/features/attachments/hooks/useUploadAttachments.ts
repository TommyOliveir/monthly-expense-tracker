import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { attachmentKeys } from "../queries/attachmentKeys";
import type { IAttachmentListParams } from "../types/attachment";
import { uploadAttachmentFile } from "../utils/uploadAttachmentFile";

/**
 * Uploads files one after another (see uploadAttachmentFile). A file that
 * fails stops the rest; the ones before it stay.
 */
export function useUploadAttachments(params: IAttachmentListParams) {
  const queryClient = useQueryClient();
  // 0–1 across all files of the current upload, or null when idle.
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const {
    mutate: uploadAttachments,
    isPending: isUploading,
    error: uploadError,
    reset: resetUpload,
  } = useMutation({
    mutationFn: async (files: File[]) => {
      setUploadProgress(0);
      for (const [index, file] of files.entries()) {
        await uploadAttachmentFile(params, file, (fraction) =>
          setUploadProgress((index + fraction) / files.length),
        );
      }
    },
    onSettled: () => {
      setUploadProgress(null);
      // Also after a failure, so files finished before it show up.
      return queryClient.invalidateQueries({
        queryKey: attachmentKeys.list(params),
      });
    },
  });

  return {
    uploadAttachments,
    isUploading,
    uploadProgress,
    uploadError,
    resetUpload,
  };
}
