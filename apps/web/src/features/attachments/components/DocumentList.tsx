import { FileTextIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { formatManilaDate } from "@/shared/lib/format";
import type { IAttachment } from "../types/attachment";
import { formatFileSize } from "../utils/attachmentRules";

interface IDocumentListProps {
  documents: IAttachment[];
  onDelete: (document: IAttachment) => void;
}

export const DocumentList = ({ documents, onDelete }: IDocumentListProps) => {
  return (
    <ul className="divide-y rounded-lg border">
      {documents.map((document) => (
        <li key={document.id} className="flex items-center gap-3 px-3 py-2.5">
          <FileTextIcon
            aria-hidden
            className="size-5 shrink-0 text-muted-foreground"
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <a
              href={document.url}
              target="_blank"
              rel="noreferrer"
              className="truncate text-sm font-medium underline-offset-4 hover:underline"
            >
              {document.caption ?? document.fileName}
            </a>
            <span className="text-xs text-muted-foreground">
              {formatFileSize(document.sizeBytes)} ·{" "}
              {formatManilaDate(document.createdAt)}
            </span>
          </div>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Delete ${document.fileName}`}
            onClick={() => onDelete(document)}
          >
            <Trash2Icon aria-hidden />
          </Button>
        </li>
      ))}
    </ul>
  );
};
