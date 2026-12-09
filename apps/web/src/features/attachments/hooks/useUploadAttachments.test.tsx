import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { uploadToPresignedUrl } from "@/shared/api/uploadToPresignedUrl";
import { useUploadAttachments } from "./useUploadAttachments";
import { completeAttachment, presignAttachment } from "../api/attachments";
import { attachmentKeys } from "../queries/attachmentKeys";
import type { IAttachmentListParams } from "../types/attachment";
import { makeAttachment } from "../test-fixtures/attachmentFixtures";

vi.mock("../api/attachments", () => ({
  presignAttachment: vi.fn(),
  completeAttachment: vi.fn(),
}));
vi.mock("@/shared/api/uploadToPresignedUrl", () => ({
  uploadToPresignedUrl: vi.fn(),
}));

const PARAMS: IAttachmentListParams = {
  kind: "PROPERTY_PHOTO",
  parentType: "PROPERTY",
  parentId: "property-1",
};

function renderUploadHook() {
  const queryClient = new QueryClient();
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useUploadAttachments(PARAMS), {
    wrapper,
  });
  return { result, invalidateQueries };
}

const photo = new File(["pixels"], "living-room.jpg", { type: "image/jpeg" });

describe("useUploadAttachments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(presignAttachment).mockResolvedValue({
      attachment: makeAttachment(),
      uploadUrl: "https://r2.example/upload",
      expiresIn: 300,
    });
    vi.mocked(completeAttachment).mockResolvedValue(makeAttachment());
  });

  it("should presign, upload and then confirm each file", async () => {
    vi.mocked(uploadToPresignedUrl).mockResolvedValue();
    const { result, invalidateQueries } = renderUploadHook();

    result.current.uploadAttachments([photo]);

    await waitFor(() => expect(completeAttachment).toHaveBeenCalledOnce());
    expect(presignAttachment).toHaveBeenCalledWith({
      ...PARAMS,
      fileName: "living-room.jpg",
      contentType: "image/jpeg",
      sizeBytes: photo.size,
    });
    expect(uploadToPresignedUrl).toHaveBeenCalledWith(
      "https://r2.example/upload",
      photo,
      expect.objectContaining({ contentType: "image/jpeg" }),
    );
    await waitFor(() =>
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: attachmentKeys.list(PARAMS),
      }),
    );
  });

  it("should not mark complete when the PUT fails", async () => {
    vi.mocked(uploadToPresignedUrl).mockRejectedValue(
      new Error("The upload was rejected (403)."),
    );
    const { result } = renderUploadHook();

    result.current.uploadAttachments([photo]);

    await waitFor(() =>
      expect(result.current.uploadError?.message).toBe(
        "The upload was rejected (403).",
      ),
    );
    expect(completeAttachment).not.toHaveBeenCalled();
    expect(result.current.uploadProgress).toBeNull();
  });
});
