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
import { Button } from "@/shared/components/ui/button";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { cn } from "@/shared/lib/utils";
import { getManilaToday } from "@/shared/lib/calendarDate";
import { AttachmentSection } from "@/features/rentals/attachments/components/AttachmentSection";
import { BookingCharges } from "@/features/rentals/payment/components/BookingCharges";
import { BOOKING_KINDS } from "@/features/rentals/shared/constants/bookingKinds";
import type { ILeaseWithUnit, IStayWithUnit } from "../types/booking";
import { useDeleteLease } from "../hooks/useDeleteLease";
import { useDeleteStay } from "../hooks/useDeleteStay";
import { getLeaseState } from "../utils/bookingLabels";
import { EndLeaseDialog } from "./EndLeaseDialog";
import { LeaseCard } from "./LeaseCard";
import { LeaseFormDialog } from "./LeaseFormDialog";
import { StayFormDialog } from "./StayFormDialog";
import { StayList } from "./StayList";

interface ITenantBookingsSectionProps {
  tenantId: string;
  leases: ILeaseWithUnit[];
  stays: IStayWithUnit[];
}

interface IFormDialogState<T> {
  open: boolean;
  // The booking being edited; undefined while adding one.
  booking?: T;
}

const { LEASE, STAY } = BOOKING_KINDS;
const LeaseIcon = LEASE.Icon;
const StayIcon = STAY.Icon;

type PendingDelete =
  | { kind: "LEASE"; lease: ILeaseWithUnit }
  | { kind: "STAY"; stay: IStayWithUnit };

/** A tenant's long-term leases and short stays, with their actions. */
export const TenantBookingsSection = ({
  tenantId,
  leases,
  stays,
}: ITenantBookingsSectionProps) => {
  const today = getManilaToday();
  const { deleteLease, isDeletingLease } = useDeleteLease();
  const { deleteStay, isDeletingStay } = useDeleteStay();
  const [leaseDialog, setLeaseDialog] = useState<
    IFormDialogState<ILeaseWithUnit>
  >({ open: false });
  const [stayDialog, setStayDialog] = useState<IFormDialogState<IStayWithUnit>>(
    { open: false },
  );
  const [leaseToEnd, setLeaseToEnd] = useState<ILeaseWithUnit | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(
    null,
  );

  const isDeleting = isDeletingLease || isDeletingStay;
  const deleteCallbacks = {
    onSuccess: () => {
      toast.success(
        pendingDelete?.kind === "LEASE" ? "Lease deleted" : "Stay deleted",
      );
      setPendingDelete(null);
    },
    onError: (error: Error) =>
      toast.error("Couldn't delete it.", {
        description: getErrorMessage(error),
      }),
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === "LEASE") {
      deleteLease(pendingDelete.lease.id, deleteCallbacks);
    } else {
      deleteStay(pendingDelete.stay.id, deleteCallbacks);
    }
  };

  return (
    <section aria-label="Leases and stays" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-medium">Leases and stays</h2>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="h-10 px-4"
            onClick={() => setLeaseDialog({ open: true })}
          >
            <LeaseIcon aria-hidden className={LEASE.iconClass} />
            Add lease
          </Button>
          <Button
            variant="outline"
            className="h-10 px-4"
            onClick={() => setStayDialog({ open: true })}
          >
            <StayIcon aria-hidden className={STAY.iconClass} />
            Book stay
          </Button>
        </div>
      </div>

      {leases.length === 0 && stays.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No leases or stays yet. Add a lease for a monthly tenant, or book a
          stay for a short-term guest.
        </p>
      )}

      {leases.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            <LeaseIcon aria-hidden className={cn("size-4", LEASE.iconClass)} />
            Monthly leases
          </h3>
          {leases.map((lease) => (
            <LeaseCard
              key={lease.id}
              lease={lease}
              state={getLeaseState(lease, today)}
              onEdit={() => setLeaseDialog({ open: true, booking: lease })}
              onEnd={() => setLeaseToEnd(lease)}
              onDelete={() => setPendingDelete({ kind: "LEASE", lease })}
            >
              <BookingCharges parent={{ leaseId: lease.id }} />
              <AttachmentSection
                title="Lease documents"
                emptyText="No documents yet. Upload the signed contract and IDs here."
                uploadLabel="Add documents"
                kind="LEASE_DOCUMENT"
                parentType="LEASE"
                parentId={lease.id}
              />
            </LeaseCard>
          ))}
        </div>
      )}

      {stays.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            <StayIcon aria-hidden className={cn("size-4", STAY.iconClass)} />
            Short stays
          </h3>
          <StayList
            stays={stays}
            today={today}
            onEdit={(stay) => setStayDialog({ open: true, booking: stay })}
            onDelete={(stay) => setPendingDelete({ kind: "STAY", stay })}
            renderPayments={(stay) => (
              <BookingCharges parent={{ stayId: stay.id }} />
            )}
          />
        </div>
      )}

      <LeaseFormDialog
        open={leaseDialog.open}
        onClose={() => setLeaseDialog({ open: false })}
        tenantId={tenantId}
        lease={leaseDialog.booking}
      />
      <StayFormDialog
        open={stayDialog.open}
        onClose={() => setStayDialog({ open: false })}
        tenantId={tenantId}
        stay={stayDialog.booking}
      />
      <EndLeaseDialog
        open={leaseToEnd !== null}
        onClose={() => setLeaseToEnd(null)}
        lease={leaseToEnd}
      />

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(nextOpen) => !nextOpen && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingDelete?.kind === "LEASE"
                ? "Delete this lease?"
                : "Delete this stay?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.kind === "LEASE"
                ? "Use it only for a lease added by mistake: to close a real lease, end it instead. Its documents and unpaid charges are deleted too."
                : "Use this for a cancelled booking. Its unpaid charge is deleted too, and it can't be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};
