"use client";

import { useState } from "react";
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
import { Skeleton } from "@/shared/components/ui/skeleton";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import type { IYearMonth } from "@/shared/lib/yearMonth";
import type { IInternetMonth, IInternetRow } from "../types/utility";
import { useDeleteInternetBill } from "../hooks/useDeleteInternetBill";
import { InternetBillFormDialog } from "./InternetBillFormDialog";
import { InternetBillList } from "./InternetBillList";

interface IInternetBillSectionProps {
  internetMonth: IInternetMonth | undefined;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  month: IYearMonth;
}

/** The month's internet bills on the Utilities page; hidden when no unit has internet. */
export const InternetBillSection = ({
  internetMonth,
  isLoading,
  error,
  onRetry,
  month,
}: IInternetBillSectionProps) => {
  const { deleteInternetBill, isDeletingInternetBill } =
    useDeleteInternetBill();
  const [editingRow, setEditingRow] = useState<IInternetRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<IInternetRow | null>(null);

  const rows = internetMonth?.rows ?? [];

  const handleConfirmDelete = () => {
    const entry = pendingDelete?.entry;
    if (!entry) return;
    deleteInternetBill(entry.id, {
      onSuccess: () => {
        toast.success("Internet bill deleted");
        setPendingDelete(null);
      },
      onError: (deleteError) =>
        toast.error("Couldn't delete the internet bill.", {
          description: getErrorMessage(deleteError),
        }),
    });
  };

  if (isLoading) {
    return <Skeleton aria-hidden className="h-24 rounded-xl" />;
  }
  if (error && !internetMonth) {
    return (
      <RetryAlert
        variant="destructive"
        title="Couldn't load the internet bills"
        description={getErrorMessage(error)}
        onRetry={onRetry}
      />
    );
  }
  if (rows.length === 0) return null;

  return (
    <section aria-label="Internet" className="flex flex-col gap-3">
      <h2 className="font-display text-xl font-medium">Internet</h2>
      {/* A failed refresh must not hide the saved data already on screen. */}
      {error && (
        <RetryAlert
          variant="default"
          title="Couldn't refresh. Showing your saved data."
          description={getErrorMessage(error)}
          onRetry={onRetry}
        />
      )}
      <InternetBillList
        rows={rows}
        onEnterBill={setEditingRow}
        onDeleteBill={setPendingDelete}
      />

      <InternetBillFormDialog
        open={editingRow !== null}
        onClose={() => setEditingRow(null)}
        row={editingRow}
        month={month}
        suggestedBilledOn={internetMonth?.suggestedBilledOn ?? ""}
      />

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(nextOpen) => !nextOpen && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete the internet bill for unit {pendingDelete?.unit.label}?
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
    </section>
  );
};
