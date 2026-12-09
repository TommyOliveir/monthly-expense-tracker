import { Trash2Icon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import type { IAttachment } from "../types/attachment";

interface IPhotoGalleryProps {
  photos: IAttachment[];
  onDelete: (photo: IAttachment) => void;
}

export const PhotoGallery = ({ photos, onDelete }: IPhotoGalleryProps) => {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {photos.map((photo) => (
        <li
          key={photo.id}
          className="group relative overflow-hidden rounded-lg border bg-muted"
        >
          <a href={photo.url} target="_blank" rel="noreferrer">
            {/* Signed R2 URLs change on every fetch and expire, so they can't
                go through next/image's optimizer cache. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url}
              alt={photo.caption ?? photo.fileName}
              loading="lazy"
              className="aspect-4/3 w-full object-cover"
            />
          </a>
          <Button
            type="button"
            size="icon-sm"
            variant="secondary"
            className="absolute top-2 right-2 shadow-sm"
            aria-label={`Delete ${photo.fileName}`}
            onClick={() => onDelete(photo)}
          >
            <Trash2Icon aria-hidden />
          </Button>
        </li>
      ))}
    </ul>
  );
};
