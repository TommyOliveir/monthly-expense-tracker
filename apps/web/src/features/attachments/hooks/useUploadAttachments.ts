import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { uploadToPresignedUrl } from "@/shared/api/uploadToPresignedUrl";
import { attachmentKeys } from "../queries/attachmentKeys";
import * as attachmentApi from "../api/attachments";
import type { IAttachmentListParams } from "../types/attachment";

/**
 * Uploads files one after another: the API checks each file and returns a
 * presigned URL, the browser PUTs the file to R2, then the API confirms the
 * object exists. A file that fails stops the rest; the ones before it stay.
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
        const { attachment, uploadUrl } = await attachmentApi.presignAttachment(
          {
            ...params,
            fileName: file.name,
            contentType: file.type,
            sizeBytes: file.size,
          },
        );
        await uploadToPresignedUrl(uploadUrl, file, {
          contentType: file.type,
          onProgress: (fraction) =>
            setUploadProgress((index + fraction) / files.length),
        });
        await attachmentApi.completeAttachment(attachment.id);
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
