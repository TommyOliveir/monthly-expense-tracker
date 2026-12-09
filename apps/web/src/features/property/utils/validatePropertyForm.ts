import type { IProperty, IPropertyPayload } from "../types/property";
import type {
  IPropertyFormValues,
  PropertyFormErrors,
} from "../types/propertyForm";

// Same limits as CreatePropertyDto in the API.
const MAX_NAME_LENGTH = 100;
const MAX_ADDRESS_LENGTH = 200;
const MAX_NOTES_LENGTH = 1000;

type PropertyFormValidation =
  | { ok: true; payload: IPropertyPayload }
  | { ok: false; errors: PropertyFormErrors };

export function getPropertyFormValues(
  property?: IProperty,
): IPropertyFormValues {
  return {
    name: property?.name ?? "",
    type: property?.type ?? "CONDO",
    addressLine: property?.addressLine ?? "",
    barangay: property?.barangay ?? "",
    city: property?.city ?? "Iloilo City",
    province: property?.province ?? "Iloilo",
    notes: property?.notes ?? "",
  };
}

export function validatePropertyForm(
  values: IPropertyFormValues,
): PropertyFormValidation {
  const errors: PropertyFormErrors = {};
  const name = values.name.trim();
  const addressLine = values.addressLine.trim();
  const city = values.city.trim();
  const province = values.province.trim();
  const notes = values.notes.trim();

  if (!name) {
    errors.name = "Give the property a name, like the building's.";
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.name = `Keep it under ${MAX_NAME_LENGTH} characters.`;
  }
  if (!addressLine) {
    errors.addressLine = "Enter the street address.";
  } else if (addressLine.length > MAX_ADDRESS_LENGTH) {
    errors.addressLine = `Keep it under ${MAX_ADDRESS_LENGTH} characters.`;
  }
  if (!city) errors.city = "Enter the city or municipality.";
  if (!province) errors.province = "Enter the province.";
  if (notes.length > MAX_NOTES_LENGTH) {
    errors.notes = `Keep notes under ${MAX_NOTES_LENGTH} characters.`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    payload: {
      name,
      type: values.type,
      addressLine,
      barangay: values.barangay.trim() || null,
      city,
      province,
      notes: notes || null,
    },
  };
}
