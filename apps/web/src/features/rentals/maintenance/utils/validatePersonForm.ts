import { validatePhone } from "@/features/rentals/shared/lib/validatePhone";
import type {
  IMaintenancePerson,
  IMaintenancePersonPayload,
} from "../types/maintenance";
import type {
  IPersonFormValues,
  PersonFormErrors,
} from "../types/maintenanceForm";

// Same rules as CreateMaintenancePersonDto in the API.
const MAX_NAME_LENGTH = 100;
const MAX_NOTES_LENGTH = 1000;

type PersonFormValidation =
  | { ok: true; payload: IMaintenancePersonPayload }
  | { ok: false; errors: PersonFormErrors };

export function getPersonFormValues(
  person?: IMaintenancePerson,
): IPersonFormValues {
  return {
    name: person?.name ?? "",
    phone: person?.phone ?? "",
    trade: person?.trade ?? "GENERAL",
    notes: person?.notes ?? "",
  };
}

export function validatePersonForm(
  values: IPersonFormValues,
): PersonFormValidation {
  const errors: PersonFormErrors = {};
  const name = values.name.trim();
  const phone = values.phone.trim();
  const notes = values.notes.trim();

  if (!name) {
    errors.name = "Enter their name.";
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.name = `Keep it under ${MAX_NAME_LENGTH} characters.`;
  }
  errors.phone = validatePhone(phone);
  if (notes.length > MAX_NOTES_LENGTH) {
    errors.notes = `Keep it under ${MAX_NOTES_LENGTH} characters.`;
  }

  if (Object.values(errors).some(Boolean)) return { ok: false, errors };
  return {
    ok: true,
    payload: { name, phone, trade: values.trade, notes: notes || null },
  };
}
