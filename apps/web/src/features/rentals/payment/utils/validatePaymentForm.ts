import { getManilaToday, isCalendarDate } from "@/shared/lib/calendarDate";
import { formatCurrency } from "@/shared/lib/format";
import { parseAmount } from "@/shared/lib/money";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import type { ICharge, IPaymentPayload } from "../types/payment";
import type {
  IPaymentFormValues,
  PaymentFormErrors,
} from "../types/paymentForm";

// Same limits as CreatePaymentDto in the API.
const MAX_REFERENCE_LENGTH = 100;
const MAX_NOTES_LENGTH = 500;

type PaymentFormValidation =
  | { ok: true; payload: IPaymentPayload }
  | { ok: false; errors: PaymentFormErrors };

/** Starts with the whole balance, paid today in cash. */
export function getPaymentFormValues(
  charge: Pick<ICharge, "balance">,
): IPaymentFormValues {
  return {
    amount: String(charge.balance),
    paidOn: getManilaToday(),
    method: "CASH",
    reference: "",
    notes: "",
  };
}

export function validatePaymentForm(
  values: IPaymentFormValues,
  balance: number,
): PaymentFormValidation {
  const errors: PaymentFormErrors = {};
  const amount = parseAmount(values.amount);
  const reference = values.reference.trim();
  const notes = values.notes.trim();

  if (!amount.ok) {
    errors.amount = amount.error;
  } else if (amount.value > balance) {
    errors.amount = `That's more than the ${formatCurrency(balance, RENT_CURRENCY)} balance.`;
  }
  if (!isCalendarDate(values.paidOn)) {
    errors.paidOn = "Enter the date it was paid.";
  } else if (values.paidOn > getManilaToday()) {
    errors.paidOn = "The payment date can't be in the future.";
  }
  if (reference.length > MAX_REFERENCE_LENGTH) {
    errors.reference = `Keep it under ${MAX_REFERENCE_LENGTH} characters.`;
  }
  if (notes.length > MAX_NOTES_LENGTH) {
    errors.notes = `Keep notes under ${MAX_NOTES_LENGTH} characters.`;
  }

  if (!amount.ok || Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    payload: {
      amount: amount.value,
      paidOn: values.paidOn,
      method: values.method,
      reference: reference || null,
      notes: notes || null,
    },
  };
}
