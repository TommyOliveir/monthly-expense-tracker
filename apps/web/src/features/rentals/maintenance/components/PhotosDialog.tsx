import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { AttachmentSection } from "@/features/rentals/attachments/components/AttachmentSection";
import type { IMaintenanceRequest } from "../types/maintenance";
import { UnitName } from "@/features/rentals/shared/components/UnitName";

interface IPhotosDialogProps {
  open: boolean;
  onClose: () => void;
  request: IMaintenanceRequest | null;
}

/** Before and after photos of one repair; links are only fetched while open. */
export const PhotosDialog = ({
  open,
  onClose,
  request,
}: IPhotosDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-lg">
        {request && (
          <>
            <DialogHeader>
              <DialogTitle className="font-display text-xl">
                {request.title}
              </DialogTitle>
              <DialogDescription>
                <UnitName
                  label={request.unit.label}
                  propertyName={request.unit.property.name}
                />
              </DialogDescription>
            </DialogHeader>
            <AttachmentSection
              title="Photos"
              emptyText="No photos yet. Add what it looked like before and after."
              uploadLabel="Add photos"
              kind="MAINTENANCE_PHOTO"
              parentType="MAINTENANCE_REQUEST"
              parentId={request.id}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
