"use client";

import { useState } from "react";
import { CircleAlertIcon } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { useOnlineStatus } from "@/features/core/pwa/hooks/useOnlineStatus";
import type { IAttachment, IAttachmentListParams } from "../types/attachment";
import { ATTACHMENT_RULES, getFileProblem } from "../utils/attachmentRules";
import { useAttachments } from "../hooks/useAttachments";
import { useUploadAttachments } from "../hooks/useUploadAttachments";
import { useDeleteAttachment } from "../hooks/useDeleteAttachment";
import { AttachmentUploader } from "./AttachmentUploader";
import { PhotoGallery } from "./PhotoGallery";
import { DocumentList } from "./DocumentList";

interface IAttachmentSectionProps extends IAttachmentListParams {
  title: string;
  emptyText: string;
  uploadLabel: string;
}

/** The photos or documents of one property, unit, lease, … */
export const AttachmentSection = ({
  title,
  emptyText,
  uploadLabel,
  ...params
}: IAttachmentSectionProps) => {
  const rule = ATTACHMENT_RULES[params.kind];
  const isOnline = useOnlineStatus();
  const {
    attachments,
    isAttachmentsLoading,
    attachmentsError,
    refetchAttachments,
  } = useAttachments(params);
  const {
    uploadAttachments,
    isUploading,
    uploadProgress,
    uploadError,
    resetUpload,
  } = useUploadAttachments(params);
  const { deleteAttachment, isDeletingAttachment } = useDeleteAttachment();
  const [fileProblem, setFileProblem] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<IAttachment | null>(null);

  const handleFilesSelected = (files: File[]) => {
    resetUpload();
    const problem = files
      .map((file) => getFileProblem(file, params.kind))
      .find((message) => message !== null);
    setFileProblem(problem ?? null);
    if (problem) return;
    uploadAttachments(files, {
      onSuccess: () =>
        toast.success(
          files.length === 1
            ? "File uploaded"
            : `${files.length} files uploaded`,
        ),
    });
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    deleteAttachment(pendingDelete.id, {
      onSuccess: () => {
        toast.success(`Deleted ${pendingDelete.fileName}`);
        setPendingDelete(null);
      },
      onError: (error) =>
        toast.error("Couldn't delete the file.", {
          description: getErrorMessage(error),
        }),
    });
  };

  const errorMessage =
    fileProblem ?? (uploadError ? getErrorMessage(uploadError) : null);

  const renderList = () => {
    if (isAttachmentsLoading) {
      return <Skeleton className="h-32 rounded-lg" />;
    }
    if (attachmentsError) {
      return (
        <RetryAlert
          variant="destructive"
          title={`Couldn't load the ${title.toLowerCase()}`}
          description={getErrorMessage(attachmentsError)}
          onRetry={() => void refetchAttachments()}
        />
      );
    }
    if (attachments.length === 0) {
      return <p className="text-sm text-muted-foreground">{emptyText}</p>;
    }
    return rule.media === "photo" ? (
      <PhotoGallery photos={attachments} onDelete={setPendingDelete} />
    ) : (
      <DocumentList documents={attachments} onDelete={setPendingDelete} />
    );
  };

  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="font-display text-xl font-medium">{title}</h2>
        <AttachmentUploader
          label={uploadLabel}
          accept={rule.accept}
          isUploading={isUploading}
          progress={uploadProgress}
          disabled={!isOnline}
          onFilesSelected={handleFilesSelected}
        />
      </div>

      {errorMessage && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      {renderList()}

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(nextOpen) => !nextOpen && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete “{pendingDelete?.fileName}”?
            </AlertDialogTitle>
            <AlertDialogDescription>
              The file is removed for good.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingAttachment}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeletingAttachment}
            >
              {isDeletingAttachment ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};
