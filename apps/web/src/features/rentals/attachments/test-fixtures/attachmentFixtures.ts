import type { IAttachment } from "../types/attachment";

export function makeAttachment(overrides: Partial<IAttachment> = {}) {
  return {
    id: "attachment-1",
    kind: "PROPERTY_PHOTO",
    fileName: "living-room.jpg",
    contentType: "image/jpeg",
    sizeBytes: 2_000_000,
    caption: null,
    createdAt: "2026-12-08T02:00:00.000Z",
    url: "https://files.example/living-room.jpg?signature=abc",
    ...overrides,
  } satisfies IAttachment;
}
