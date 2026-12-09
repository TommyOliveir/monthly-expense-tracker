import type { IProperty, PropertyType, UnitStatus } from "../types/property";

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  CONDO: "Condo",
  HOUSE: "House",
  APARTMENT: "Apartment",
  ROOM: "Room",
};

export const UNIT_STATUS_LABELS: Record<UnitStatus, string> = {
  VACANT: "Vacant",
  OCCUPIED: "Occupied",
  MAINTENANCE: "Under repair",
  UNLISTED: "Not for rent",
};

// Rents are in pesos whatever currency the personal tracker uses.
export const RENT_CURRENCY = "PHP";

/** "Megaworld Blvd, Brgy. San Rafael, Iloilo City" */
export function formatPropertyAddress(
  property: Pick<IProperty, "addressLine" | "barangay" | "city">,
) {
  return [
    property.addressLine,
    property.barangay ? `Brgy. ${property.barangay}` : null,
    property.city,
  ]
    .filter(Boolean)
    .join(", ");
}
