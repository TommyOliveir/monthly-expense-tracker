"use client";

import { toast } from "sonner";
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
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import type { IMeterRow } from "../types/utility";
import { useDeleteMeterReading } from "../hooks/useDeleteMeterReading";
import { UTILITY_LABELS } from "../utils/utilityLabels";

interface IDeleteMeterReadingDialogProps {
  open: boolean;
  onClose: () => void;
  row: IMeterRow | null;
}

export const DeleteMeterReadingDialog = ({
  open,
  onClose,
  row,
}: IDeleteMeterReadingDialogProps) => {
  const { deleteMeterReading, isDeletingMeterReading } =
    useDeleteMeterReading();

  const handleConfirmDelete = () => {
    const reading = row?.reading;
    if (!reading) return;
    deleteMeterReading(reading.id, {
      onSuccess: () => {
        toast.success("Reading deleted");
        onClose();
      },
      onError: (error) =>
        toast.error("Couldn't delete the reading.", {
          description: getErrorMessage(error),
        }),
    });
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => !nextOpen && onClose()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Delete the {row && UTILITY_LABELS[row.utility].toLowerCase()}{" "}
            reading for unit {row?.unit.label}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Its bill is removed from the tenant&apos;s balance too. A bill with
            payments can&apos;t be removed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeletingMeterReading}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={handleConfirmDelete}
            disabled={isDeletingMeterReading}
          >
            {isDeletingMeterReading ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
