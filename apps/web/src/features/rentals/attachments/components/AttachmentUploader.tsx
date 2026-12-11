"use client";

import { useRef, type ChangeEvent } from "react";
import { UploadIcon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Progress } from "@/shared/components/ui/progress";
import { Spinner } from "@/shared/components/ui/spinner";

interface IAttachmentUploaderProps {
  label: string;
  accept: string;
  isUploading: boolean;
  // 0–1 while uploading, null otherwise.
  progress: number | null;
  disabled?: boolean;
  onFilesSelected: (files: File[]) => void;
}

/** A button that opens the file picker (camera or library on iPhone). */
export const AttachmentUploader = ({
  label,
  accept,
  isUploading,
  progress,
  disabled = false,
  onFilesSelected,
}: IAttachmentUploaderProps) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    // Clear the input so picking the same file again still fires a change.
    event.target.value = "";
    if (files.length > 0) onFilesSelected(files);
  };

  const percent = progress === null ? null : Math.round(progress * 100);

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple
        hidden
        onChange={handleChange}
      />
      <Button
        type="button"
        variant="outline"
        className="h-10 w-fit px-4"
        disabled={disabled || isUploading}
        onClick={() => inputRef.current?.click()}
      >
        {isUploading ? <Spinner aria-hidden /> : <UploadIcon aria-hidden />}
        {isUploading ? "Uploading…" : label}
      </Button>
      {percent !== null && (
        <Progress
          value={percent}
          aria-label={`Upload progress ${percent}%`}
          className="max-w-xs"
        />
      )}
    </div>
  );
};
