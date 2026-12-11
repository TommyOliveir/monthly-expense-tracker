import { getManilaToday, isCalendarDate } from "@/shared/lib/calendarDate";
import { parseAmount } from "@/shared/lib/money";
import type {
  IBillMaintenancePayload,
  IMaintenanceRequest,
} from "../types/maintenance";
import type { BillFormErrors, IBillFormValues } from "../types/maintenanceForm";

// Same limit as BillMaintenanceRequestDto in the API (and a charge's
// description).
const MAX_DESCRIPTION_LENGTH = 100;

type BillFormValidation =
  | { ok: true; payload: IBillMaintenancePayload }
  | { ok: false; errors: BillFormErrors };

export function getBillFormValues(
  request: IMaintenanceRequest,
): IBillFormValues {
  return {
    amount: request.cost ? String(request.cost) : "",
    dueDate: getManilaToday(),
    description: `Repair: ${request.title}`.slice(0, MAX_DESCRIPTION_LENGTH),
  };
}

export function validateBillForm(values: IBillFormValues): BillFormValidation {
  const errors: BillFormErrors = {};
  const description = values.description.trim();
  const amount = parseAmount(values.amount);

  if (!amount.ok) errors.amount = amount.error;
  if (!isCalendarDate(values.dueDate)) errors.dueDate = "Enter a valid date.";
  if (!description) {
    errors.description = "Say what the tenant is paying for.";
  } else if (description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Keep it under ${MAX_DESCRIPTION_LENGTH} characters.`;
  }

  if (!amount.ok || Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    payload: { amount: amount.value, dueDate: values.dueDate, description },
  };
}
