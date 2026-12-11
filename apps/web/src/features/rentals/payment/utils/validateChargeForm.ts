import {
  getManilaToday,
  isCalendarDate,
  toDateInput,
} from "@/shared/lib/calendarDate";
import { parseAmount } from "@/shared/lib/money";
import type { ICharge, IUpdateChargePayload } from "../types/payment";
import type { ChargeFormErrors, IChargeFormValues } from "../types/paymentForm";

// Same limit as CreateChargeDto in the API.
const MAX_DESCRIPTION_LENGTH = 100;

type ChargeFormValidation =
  | { ok: true; payload: IUpdateChargePayload }
  | { ok: false; errors: ChargeFormErrors };

export function getChargeFormValues(charge?: ICharge): IChargeFormValues {
  return {
    description: charge?.description ?? "",
    amount: charge ? String(charge.amountDue) : "",
    dueDate: charge ? toDateInput(charge.dueDate) : getManilaToday(),
  };
}

// `example` names a typical charge ("Electricity for March").
export function validateChargeForm(
  values: IChargeFormValues,
  example: string,
): ChargeFormValidation {
  const errors: ChargeFormErrors = {};
  const description = values.description.trim();
  const amount = parseAmount(values.amount);

  if (!description) {
    errors.description = `Say what it's for, like ${example}.`;
  } else if (description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Keep it under ${MAX_DESCRIPTION_LENGTH} characters.`;
  }
  if (!amount.ok) errors.amount = amount.error;
  if (!isCalendarDate(values.dueDate)) errors.dueDate = "Enter a valid date.";

  if (!amount.ok || Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    payload: { description, amount: amount.value, dueDate: values.dueDate },
  };
}
