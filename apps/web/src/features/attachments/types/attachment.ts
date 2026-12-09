export type AttachmentKind =
  | "PROPERTY_PHOTO"
  | "PROPERTY_DOCUMENT"
  | "LEASE_DOCUMENT"
  | "MAINTENANCE_PHOTO"
  | "PAYMENT_RECEIPT";

type AttachmentParentType =
  "PROPERTY" | "UNIT" | "LEASE" | "PAYMENT" | "MAINTENANCE_REQUEST";

export interface IAttachment {
  id: string;
  kind: AttachmentKind;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  caption: string | null;
  createdAt: string;
  // Signed download link, valid for 10 minutes.
  url?: string;
}

export interface IAttachmentListParams {
  kind: AttachmentKind;
  parentType: AttachmentParentType;
  parentId: string;
}

export interface IPresignAttachmentPayload extends IAttachmentListParams {
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export interface IPresignAttachmentResponse {
  attachment: IAttachment;
  uploadUrl: string;
  expiresIn: number;
}
