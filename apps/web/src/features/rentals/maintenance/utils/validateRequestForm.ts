import {
  getManilaToday,
  isCalendarDate,
  toDateInput,
} from "@/shared/lib/calendarDate";
import { parseAmountOrNull } from "@/shared/lib/money";
import type {
  IMaintenanceRequest,
  IUpdateMaintenanceRequestPayload,
} from "../types/maintenance";
import type {
  IRequestFormValues,
  RequestFormErrors,
} from "../types/maintenanceForm";

// Same limits as CreateMaintenanceRequestDto in the API.
const MAX_TITLE_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 2000;

// The unit comes apart from the payload: only a new request sends it.
type RequestFormValidation =
  | { ok: true; unitId: string; payload: IUpdateMaintenanceRequestPayload }
  | { ok: false; errors: RequestFormErrors };

function toOptionalDateInput(isoDate: string | null) {
  return isoDate ? toDateInput(isoDate) : "";
}

function toAmountInput(amount: number | null) {
  return amount === null ? "" : String(amount);
}

/** A new request starts on `unitId` when the page is filtered to one unit. */
export function getRequestFormValues(
  request?: IMaintenanceRequest,
  unitId = "",
): IRequestFormValues {
  return {
    unitId: request?.unit.id ?? unitId,
    title: request?.title ?? "",
    description: request?.description ?? "",
    priority: request?.priority ?? "NORMAL",
    reportedOn: request ? toDateInput(request.reportedOn) : getManilaToday(),
    scheduledOn: toOptionalDateInput(request?.scheduledOn ?? null),
    cost: toAmountInput(request?.cost ?? null),
    costPaidOn: toOptionalDateInput(request?.costPaidOn ?? null),
    tenantId: request?.tenant?.id ?? "",
    assigneeId: request?.assignee?.id ?? "",
  };
}

function validateOptionalDate(value: string) {
  return value && !isCalendarDate(value) ? "Enter a valid date." : undefined;
}

export function validateRequestForm(
  values: IRequestFormValues,
): RequestFormValidation {
  const errors: RequestFormErrors = {};
  const title = values.title.trim();
  const description = values.description.trim();
  const cost = parseAmountOrNull(values.cost);

  if (!values.unitId) errors.unitId = "Choose the unit that needs the repair.";
  if (!title) {
    errors.title = "Say what needs fixing, like Leaking sink.";
  } else if (title.length > MAX_TITLE_LENGTH) {
    errors.title = `Keep it under ${MAX_TITLE_LENGTH} characters.`;
  }
  if (description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Keep it under ${MAX_DESCRIPTION_LENGTH} characters.`;
  }
  if (!isCalendarDate(values.reportedOn)) {
    errors.reportedOn = "Enter a valid date.";
  }
  errors.scheduledOn = validateOptionalDate(values.scheduledOn);
  if (!cost.ok) errors.cost = cost.error;
  errors.costPaidOn = validateOptionalDate(values.costPaidOn);
  if (values.costPaidOn && cost.ok && cost.value === null) {
    errors.costPaidOn = "Enter the cost first.";
  }

  if (!cost.ok || Object.values(errors).some(Boolean)) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    unitId: values.unitId,
    payload: {
      title,
      description: description || null,
      priority: values.priority,
      reportedOn: values.reportedOn,
      scheduledOn: values.scheduledOn || null,
      cost: cost.value,
      costPaidOn: values.costPaidOn || null,
      tenantId: values.tenantId || null,
      assigneeId: values.assigneeId || null,
    },
  };
}
