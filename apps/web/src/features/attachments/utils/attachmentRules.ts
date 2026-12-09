import type { AttachmentKind } from "../types/attachment";

const MB = 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];

interface IAttachmentRule {
  media: "photo" | "document";
  accept: string;
  maxBytes: number;
}

// Mirrors ATTACHMENT_RULES in the API, which is the real check; this only
// spares a round trip (and a Render cold start) for a file that would fail.
export const ATTACHMENT_RULES: Record<AttachmentKind, IAttachmentRule> = {
  PROPERTY_PHOTO: {
    media: "photo",
    accept: IMAGE_TYPES.join(","),
    maxBytes: 10 * MB,
  },
  PROPERTY_DOCUMENT: {
    media: "document",
    accept: ["application/pdf", ...IMAGE_TYPES].join(","),
    maxBytes: 20 * MB,
  },
  LEASE_DOCUMENT: {
    media: "document",
    accept: ["application/pdf", ...IMAGE_TYPES].join(","),
    maxBytes: 20 * MB,
  },
  MAINTENANCE_PHOTO: {
    media: "photo",
    accept: IMAGE_TYPES.join(","),
    maxBytes: 10 * MB,
  },
  // A GCash or Maya screenshot, a bank slip, a scanned check.
  PAYMENT_RECEIPT: {
    media: "document",
    accept: ["application/pdf", ...IMAGE_TYPES].join(","),
    maxBytes: 10 * MB,
  },
};

/** Returns why a file can't be uploaded, or null when it can. */
export function getFileProblem(file: File, kind: AttachmentKind) {
  const rule = ATTACHMENT_RULES[kind];
  if (!file.type || !rule.accept.split(",").includes(file.type)) {
    return `“${file.name}” isn't a supported file type.`;
  }
  if (file.size > rule.maxBytes) {
    return `“${file.name}” is larger than ${rule.maxBytes / MB} MB.`;
  }
  return null;
}

export function formatFileSize(sizeBytes: number) {
  if (sizeBytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
  }
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}
