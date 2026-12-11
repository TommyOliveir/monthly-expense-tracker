import { useMutation, useQueryClient } from "@tanstack/react-query";
import { uploadAttachmentFile } from "@/features/rentals/attachments/utils/uploadAttachmentFile";
import { dashboardKeys } from "@/features/rentals/dashboard/queries/dashboardKeys";
import { utilityKeys } from "@/features/rentals/utility/queries/utilityKeys";
import { chargeKeys } from "../queries/chargeKeys";
import * as paymentApi from "../api/payment";
import type { IPaymentPayload } from "../types/payment";

interface IRecordPaymentVariables {
  chargeId: string;
  payload: IPaymentPayload;
  // An optional receipt photo or PDF, uploaded once the payment is saved.
  receipt: File | null;
}

/**
 * Saves the payment, then its receipt. The payment counts even when the
 * receipt fails to upload: `receiptError` says so, and the receipt can be
 * added again from the payment's row.
 */
async function recordPaymentWithReceipt({
  chargeId,
  payload,
  receipt,
}: IRecordPaymentVariables) {
  const payment = await paymentApi.recordPayment(chargeId, payload);
  if (!receipt) return { payment, receiptError: null };
  try {
    await uploadAttachmentFile(
      { kind: "PAYMENT_RECEIPT", parentType: "PAYMENT", parentId: payment.id },
      receipt,
    );
    return { payment, receiptError: null };
  } catch (error) {
    return {
      payment,
      receiptError: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

export function useRecordPayment() {
  const queryClient = useQueryClient();

  const { mutate: recordPayment, isPending: isRecordingPayment } = useMutation({
    mutationFn: recordPaymentWithReceipt,
    onSuccess: () =>
      // The dashboard adds up what is paid and owed; its due panel can
      // change both while it is on screen.
      Promise.all([
        queryClient.invalidateQueries({ queryKey: chargeKeys.all }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
        // A utility bill's status shows on the Utilities page.
        queryClient.invalidateQueries({ queryKey: utilityKeys.all }),
      ]),
  });

  return { recordPayment, isRecordingPayment };
}
