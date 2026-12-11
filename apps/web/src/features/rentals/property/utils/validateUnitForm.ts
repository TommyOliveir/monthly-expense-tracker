import { parseAmountOrNull } from "@/shared/lib/money";
import { parseWholeNumberOrNull } from "@/features/rentals/shared/lib/parseNumber";
import type { IUnit, IUnitPayload } from "../types/property";
import type { IUnitFormValues, UnitFormErrors } from "../types/propertyForm";

const MAX_LABEL_LENGTH = 50;

type UnitFormValidation =
  { ok: true; payload: IUnitPayload } | { ok: false; errors: UnitFormErrors };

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
    hasElectricMeter: unit?.hasElectricMeter ?? false,
    hasWaterMeter: unit?.hasWaterMeter ?? false,
    hasInternet: unit?.hasInternet ?? false,
    defaultMonthlyRent: toInput(unit?.defaultMonthlyRent ?? null),
    defaultNightlyRate: toInput(unit?.defaultNightlyRate ?? null),
  };
}

export function validateUnitForm(values: IUnitFormValues): UnitFormValidation {
  const errors: UnitFormErrors = {};
  const label = values.label.trim();

  if (!label) {
    errors.label = "Enter the unit number, like 12B.";
  } else if (label.length > MAX_LABEL_LENGTH) {
    errors.label = `Keep it under ${MAX_LABEL_LENGTH} characters.`;
  }

  // Same ranges as CreateUnitDto in the API.
  const floor = parseWholeNumberOrNull(values.floor, -10, 200);
  const bedrooms = parseWholeNumberOrNull(values.bedrooms, 0, 50);
  const bathrooms = parseWholeNumberOrNull(values.bathrooms, 0, 50);
  const areaSqm = parseAmountOrNull(values.areaSqm);
  const defaultMonthlyRent = parseAmountOrNull(values.defaultMonthlyRent);
  const defaultNightlyRate = parseAmountOrNull(values.defaultNightlyRate);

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
      hasElectricMeter: values.hasElectricMeter,
      hasWaterMeter: values.hasWaterMeter,
      hasInternet: values.hasInternet,
      defaultMonthlyRent: defaultMonthlyRent.value,
      defaultNightlyRate: defaultNightlyRate.value,
    },
  };
}
