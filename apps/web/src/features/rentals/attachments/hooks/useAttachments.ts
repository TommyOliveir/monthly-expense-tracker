import { useQuery } from "@tanstack/react-query";
import { attachmentKeys } from "../queries/attachmentKeys";
import * as attachmentApi from "../api/attachments";
import type { IAttachmentListParams } from "../types/attachment";

// The signed URLs in the response expire after 10 minutes, so the list is
// refreshed before that, dropped from memory soon after it's unused, and
// never saved to localStorage (`persist: false`, see QueryProvider).
const SIGNED_URL_REFRESH_MS = 8 * 60 * 1000;
const UNUSED_LIST_TTL_MS = 9 * 60 * 1000;

export function useAttachments(params: IAttachmentListParams) {
  const {
    data: attachments = [],
    isPending: isAttachmentsLoading,
    error: attachmentsError,
    refetch: refetchAttachments,
  } = useQuery({
    queryKey: attachmentKeys.list(params),
    queryFn: () => attachmentApi.fetchAttachments(params),
    staleTime: SIGNED_URL_REFRESH_MS,
    refetchInterval: SIGNED_URL_REFRESH_MS,
    gcTime: UNUSED_LIST_TTL_MS,
    meta: { persist: false },
  });

  return {
    attachments,
    isAttachmentsLoading,
    attachmentsError,
    refetchAttachments,
  };
}
