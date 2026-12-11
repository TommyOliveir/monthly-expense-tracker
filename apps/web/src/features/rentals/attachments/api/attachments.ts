import { del, get, post } from "@/shared/api/client";
import type {
  IAttachment,
  IAttachmentListParams,
  IPresignAttachmentPayload,
  IPresignAttachmentResponse,
} from "../types/attachment";

export function fetchAttachments({
  kind,
  parentType,
  parentId,
}: IAttachmentListParams) {
  const query = new URLSearchParams({ kind, parentType, parentId });
  return get<IAttachment[]>(`/attachments?${query.toString()}`);
}

export function presignAttachment(payload: IPresignAttachmentPayload) {
  return post<IPresignAttachmentResponse, IPresignAttachmentPayload>(
    "/attachments/presign",
    payload,
  );
}

export function completeAttachment(id: string) {
  return post<IAttachment, undefined>(`/attachments/${id}/complete`, undefined);
}

export function deleteAttachment(id: string) {
  return del<{ id: string }>(`/attachments/${id}`);
}
