import { AttachmentKind } from '@prisma/client';

export const ATTACHMENT_PARENT_TYPES = [
  'PROPERTY',
  'UNIT',
  'LEASE',
  'PAYMENT',
] as const;
export type AttachmentParentType = (typeof ATTACHMENT_PARENT_TYPES)[number];

const MB = 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
const DOCUMENT_TYPES = ['application/pdf', ...IMAGE_TYPES];

export const MAX_FILES_PER_PARENT = 30;

type KindRule = {
  parentTypes: readonly AttachmentParentType[];
  contentTypes: readonly string[];
  maxBytes: number;
};

// Which parent each kind of file may belong to, and what it may contain.
// Maintenance requests (phase 4) don't exist yet, so their photos accept no
// parent for now.
export const ATTACHMENT_RULES: Record<AttachmentKind, KindRule> = {
  PROPERTY_PHOTO: {
    parentTypes: ['PROPERTY', 'UNIT'],
    contentTypes: IMAGE_TYPES,
    maxBytes: 10 * MB,
  },
  PROPERTY_DOCUMENT: {
    parentTypes: ['PROPERTY', 'UNIT'],
    contentTypes: DOCUMENT_TYPES,
    maxBytes: 20 * MB,
  },
  LEASE_DOCUMENT: {
    parentTypes: ['LEASE'],
    contentTypes: DOCUMENT_TYPES,
    maxBytes: 20 * MB,
  },
  MAINTENANCE_PHOTO: {
    parentTypes: [],
    contentTypes: IMAGE_TYPES,
    maxBytes: 10 * MB,
  },
  // A GCash or Maya screenshot, a bank slip, a scanned check.
  PAYMENT_RECEIPT: {
    parentTypes: ['PAYMENT'],
    contentTypes: DOCUMENT_TYPES,
    maxBytes: 10 * MB,
  },
};

// Keeps keys URL-safe and readable in the R2 dashboard.
function toSafeFileName(fileName: string) {
  const safe = fileName
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(-100);
  return safe || 'file';
}

// Every key starts with the owner's id, so one user's files can be listed
// or removed in R2 without touching anyone else's.
export function buildAttachmentKey(parts: {
  userId: string;
  kind: AttachmentKind;
  parentId: string;
  attachmentId: string;
  fileName: string;
}) {
  return [
    'users',
    parts.userId,
    parts.kind.toLowerCase(),
    parts.parentId,
    `${parts.attachmentId}-${toSafeFileName(parts.fileName)}`,
  ].join('/');
}
