import type { IAttachmentListParams } from "../types/attachment";

export const attachmentKeys = {
  all: ["attachments"] as const,
  lists: () => [...attachmentKeys.all, "list"] as const,
  list: (params: IAttachmentListParams) =>
    [...attachmentKeys.lists(), params] as const,
};
