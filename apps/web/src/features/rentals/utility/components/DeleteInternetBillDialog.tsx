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
import type { IInternetRow } from "../types/utility";
import { useDeleteInternetBill } from "../hooks/useDeleteInternetBill";

interface IDeleteInternetBillDialogProps {
  open: boolean;
  onClose: () => void;
  row: IInternetRow | null;
}

export const DeleteInternetBillDialog = ({
  open,
  onClose,
  row,
}: IDeleteInternetBillDialogProps) => {
  const { deleteInternetBill, isDeletingInternetBill } =
    useDeleteInternetBill();

  const handleConfirmDelete = () => {
    const entry = row?.entry;
    if (!entry) return;
    deleteInternetBill(entry.id, {
      onSuccess: () => {
        toast.success("Internet bill deleted");
        onClose();
      },
      onError: (error) =>
        toast.error("Couldn't delete the internet bill.", {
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
            Delete the internet bill for unit {row?.unit.label}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            It is removed from the tenant&apos;s balance too. A bill with
            payments can&apos;t be removed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeletingInternetBill}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={handleConfirmDelete}
            disabled={isDeletingInternetBill}
          >
            {isDeletingInternetBill ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
