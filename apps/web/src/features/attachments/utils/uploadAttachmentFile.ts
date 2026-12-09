import { uploadToPresignedUrl } from "@/shared/api/uploadToPresignedUrl";
import * as attachmentApi from "../api/attachments";
import type { IAttachmentListParams } from "../types/attachment";

/**
 * Uploads one file: the API checks it and returns a presigned URL, the
 * browser PUTs the file to R2, then the API confirms the object exists.
 */
export async function uploadAttachmentFile(
  params: IAttachmentListParams,
  file: File,
  onProgress?: (fraction: number) => void,
) {
  const { attachment, uploadUrl } = await attachmentApi.presignAttachment({
    ...params,
    fileName: file.name,
    contentType: file.type,
    sizeBytes: file.size,
  });
  await uploadToPresignedUrl(uploadUrl, file, {
    contentType: file.type,
    onProgress,
  });
  return attachmentApi.completeAttachment(attachment.id);
}
