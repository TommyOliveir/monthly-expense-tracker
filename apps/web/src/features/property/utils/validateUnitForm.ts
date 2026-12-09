import { parseAmount } from "@/shared/lib/money";
import type { IUnit, IUnitPayload } from "../types/property";
import type { IUnitFormValues, UnitFormErrors } from "../types/propertyForm";

const MAX_LABEL_LENGTH = 50;

type UnitFormValidation =
  { ok: true; payload: IUnitPayload } | { ok: false; errors: UnitFormErrors };

type ParsedOptional =
  { ok: true; value: number | null } | { ok: false; error: string };

function toInput(value: number | null) {
  return value === null ? "" : String(value);
}

export function getUnitFormValues(unit?: IUnit): IUnitFormValues {
  return {
    label: unit?.label ?? "",
    status: unit?.manualStatus ?? "VACANT",
    floor: toInput(unit?.floor ?? null),
    areaSqm: toInput(unit?.areaSqm ?? null),
    bedrooms: toInput(unit?.bedrooms ?? null),
    bathrooms: toInput(unit?.bathrooms ?? null),
    furnished: unit?.furnished ?? false,
    defaultMonthlyRent: toInput(unit?.defaultMonthlyRent ?? null),
    defaultNightlyRate: toInput(unit?.defaultNightlyRate ?? null),
  };
}

// Same ranges as CreateUnitDto in the API.
function parseWholeNumber(
  input: string,
  min: number,
  max: number,
): ParsedOptional {
  const trimmed = input.trim();
  if (!trimmed) return { ok: true, value: null };
  if (!/^-?\d+$/.test(trimmed))
    return { ok: false, error: "Enter a whole number." };
  const value = Number(trimmed);
  if (value < min || value > max) {
    return { ok: false, error: `Enter a number from ${min} to ${max}.` };
  }
  return { ok: true, value };
}

function parseOptionalAmount(input: string): ParsedOptional {
  if (!input.trim()) return { ok: true, value: null };
  const parsed = parseAmount(input);
  return parsed.ok ? parsed : { ok: false, error: parsed.error };
}

export function validateUnitForm(values: IUnitFormValues): UnitFormValidation {
  const errors: UnitFormErrors = {};
  const label = values.label.trim();

  if (!label) {
    errors.label = "Enter the unit number, like 12B.";
  } else if (label.length > MAX_LABEL_LENGTH) {
    errors.label = `Keep it under ${MAX_LABEL_LENGTH} characters.`;
  }

  const floor = parseWholeNumber(values.floor, -10, 200);
  const bedrooms = parseWholeNumber(values.bedrooms, 0, 50);
  const bathrooms = parseWholeNumber(values.bathrooms, 0, 50);
  const areaSqm = parseOptionalAmount(values.areaSqm);
  const defaultMonthlyRent = parseOptionalAmount(values.defaultMonthlyRent);
  const defaultNightlyRate = parseOptionalAmount(values.defaultNightlyRate);

  if (!floor.ok) errors.floor = floor.error;
  if (!bedrooms.ok) errors.bedrooms = bedrooms.error;
  if (!bathrooms.ok) errors.bathrooms = bathrooms.error;
  if (!areaSqm.ok) errors.areaSqm = areaSqm.error;
  if (!defaultMonthlyRent.ok)
    errors.defaultMonthlyRent = defaultMonthlyRent.error;
  if (!defaultNightlyRate.ok)
    errors.defaultNightlyRate = defaultNightlyRate.error;

  if (
    !floor.ok ||
    !bedrooms.ok ||
    !bathrooms.ok ||
    !areaSqm.ok ||
    !defaultMonthlyRent.ok ||
    !defaultNightlyRate.ok ||
    Object.keys(errors).length > 0
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    payload: {
      label,
      status: values.status,
      floor: floor.value,
      areaSqm: areaSqm.value,
      bedrooms: bedrooms.value,
      bathrooms: bathrooms.value,
      furnished: values.furnished,
      defaultMonthlyRent: defaultMonthlyRent.value,
      defaultNightlyRate: defaultNightlyRate.value,
    },
  };
}
