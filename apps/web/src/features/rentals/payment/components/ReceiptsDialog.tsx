import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { formatCurrency, formatManilaDate } from "@/shared/lib/format";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import { AttachmentSection } from "@/features/rentals/attachments/components/AttachmentSection";
import type { IPayment } from "../types/payment";
import { describePayment } from "../utils/paymentLabels";

interface IReceiptsDialogProps {
  open: boolean;
  onClose: () => void;
  payment: IPayment | null;
}

/** The receipts of one payment; their links are only fetched while open. */
export const ReceiptsDialog = ({
  open,
  onClose,
  payment,
}: IReceiptsDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-lg">
        {payment && (
          <>
            <DialogHeader>
              <DialogTitle className="font-display text-xl">
                {formatCurrency(payment.amount, RENT_CURRENCY)} on{" "}
                {formatManilaDate(payment.paidOn)}
              </DialogTitle>
              <DialogDescription>{describePayment(payment)}</DialogDescription>
            </DialogHeader>
            <AttachmentSection
              title="Receipts"
              emptyText="No receipt yet. Add a screenshot or photo of it."
              uploadLabel="Add receipt"
              kind="PAYMENT_RECEIPT"
              parentType="PAYMENT"
              parentId={payment.id}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
