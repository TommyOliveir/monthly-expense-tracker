"use client";

import { useState } from "react";
import { PlusIcon } from "lucide-react";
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
import { Button } from "@/shared/components/ui/button";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import type { IUnit } from "../types/property";
import { useDeleteUnit } from "../hooks/useDeleteUnit";
import { UnitFormDialog } from "./UnitFormDialog";
import { UnitList } from "./UnitList";

interface IPropertyUnitsSectionProps {
  propertyId: string;
  units: IUnit[];
}

interface IUnitDialogState {
  open: boolean;
  // The unit being edited; undefined while adding one.
  unit?: IUnit;
}

export const PropertyUnitsSection = ({
  propertyId,
  units,
}: IPropertyUnitsSectionProps) => {
  const { deleteUnit, isDeletingUnit } = useDeleteUnit();
  const [unitDialog, setUnitDialog] = useState<IUnitDialogState>({
    open: false,
  });
  const [pendingDelete, setPendingDelete] = useState<IUnit | null>(null);

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    deleteUnit(pendingDelete.id, {
      onSuccess: () => {
        toast.success(`Unit ${pendingDelete.label} deleted`);
        setPendingDelete(null);
      },
      onError: (error) =>
        toast.error("Couldn't delete the unit.", {
          description: getErrorMessage(error),
        }),
    });
  };

  return (
    <section aria-label="Units" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-medium">Units</h2>
        <Button
          variant="outline"
          className="h-10 px-4"
          onClick={() => setUnitDialog({ open: true })}
        >
          <PlusIcon aria-hidden />
          Add unit
        </Button>
      </div>

      {units.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No units yet. Add each unit, room or whole house you rent out.
        </p>
      ) : (
        <UnitList
          units={units}
          onEdit={(unit) => setUnitDialog({ open: true, unit })}
          onDelete={setPendingDelete}
        />
      )}

      <UnitFormDialog
        open={unitDialog.open}
        onClose={() => setUnitDialog({ open: false })}
        propertyId={propertyId}
        unit={unitDialog.unit}
      />

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(nextOpen) => !nextOpen && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete unit {pendingDelete?.label}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Its photos and documents are deleted too. This can&apos;t be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingUnit}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeletingUnit}
            >
              {isDeletingUnit ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};
