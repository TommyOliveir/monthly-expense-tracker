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
import { formatCurrency } from "@/shared/lib/format";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import type { ChargeParent, ICharge, IPayment } from "../types/payment";
import { useDeleteCharge } from "../hooks/useDeleteCharge";
import { useDeletePayment } from "../hooks/useDeletePayment";
import { describeCharge } from "../utils/paymentLabels";
import { ChargeFormDialog } from "./ChargeFormDialog";
import { ChargeList } from "./ChargeList";
import { ReceiptsDialog } from "./ReceiptsDialog";
import { RecordPaymentDialog } from "./RecordPaymentDialog";

interface IChargeLedgerProps {
  charges: ICharge[];
  showBooking: boolean;
}

type PendingDelete =
  { kind: "PAYMENT"; payment: IPayment } | { kind: "CHARGE"; charge: ICharge };

function getParent({ leaseId, stayId }: ICharge): ChargeParent {
  if (leaseId) return { leaseId };
  if (stayId) return { stayId };
  // The API guarantees one of them (a CHECK constraint).
  throw new Error("A charge needs a lease or a stay.");
}

function describePendingDelete(pending: PendingDelete | null) {
  if (!pending) return { title: "", description: "" };
  if (pending.kind === "PAYMENT") {
    return {
      title: `Delete the ${formatCurrency(pending.payment.amount, RENT_CURRENCY)} payment?`,
      description:
        "Its receipts are deleted too, and the charge shows as unpaid again.",
    };
  }
  return {
    title: `Delete “${describeCharge(pending.charge)}”?`,
    description: `The ${pending.charge.booking.kind === "STAY" ? "guest" : "tenant"} no longer owes it. This can't be undone.`,
  };
}

/** Charges with their payments, and every action on them. */
export const ChargeLedger = ({ charges, showBooking }: IChargeLedgerProps) => {
  const { deletePayment, isDeletingPayment } = useDeletePayment();
  const { deleteCharge, isDeletingCharge } = useDeleteCharge();
  const [chargeToPay, setChargeToPay] = useState<ICharge | null>(null);
  const [chargeToEdit, setChargeToEdit] = useState<ICharge | null>(null);
  const [receiptsPayment, setReceiptsPayment] = useState<IPayment | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(
    null,
  );

  const isDeleting = isDeletingPayment || isDeletingCharge;
  const { title, description } = describePendingDelete(pendingDelete);

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    const callbacks = {
      onSuccess: () => {
        toast.success(
          pendingDelete.kind === "PAYMENT"
            ? "Payment deleted"
            : "Charge deleted",
        );
        setPendingDelete(null);
      },
      onError: (error: Error) =>
        toast.error("Couldn't delete it.", {
          description: getErrorMessage(error),
        }),
    };
    if (pendingDelete.kind === "PAYMENT") {
      deletePayment(pendingDelete.payment.id, callbacks);
    } else {
      deleteCharge(pendingDelete.charge.id, callbacks);
    }
  };

  return (
    <>
      <ChargeList
        charges={charges}
        showBooking={showBooking}
        onRecordPayment={setChargeToPay}
        onEditCharge={setChargeToEdit}
        onDeleteCharge={(charge) =>
          setPendingDelete({ kind: "CHARGE", charge })
        }
        onViewReceipts={setReceiptsPayment}
        onDeletePayment={(payment) =>
          setPendingDelete({ kind: "PAYMENT", payment })
        }
      />

      <RecordPaymentDialog
        open={chargeToPay !== null}
        onClose={() => setChargeToPay(null)}
        charge={chargeToPay}
      />
      <ReceiptsDialog
        open={receiptsPayment !== null}
        onClose={() => setReceiptsPayment(null)}
        payment={receiptsPayment}
      />
      {chargeToEdit && (
        <ChargeFormDialog
          open
          onClose={() => setChargeToEdit(null)}
          parent={getParent(chargeToEdit)}
          charge={chargeToEdit}
        />
      )}

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(nextOpen) => !nextOpen && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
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
    </>
  );
};
