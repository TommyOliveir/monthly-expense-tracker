import type {
  IProperty,
  ManualUnitStatus,
  PropertyType,
  UnitStatus,
} from "../types/property";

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

// The statuses the unit form offers; "Occupied" follows leases and stays.
export const MANUAL_UNIT_STATUSES: ManualUnitStatus[] = [
  "VACANT",
  "MAINTENANCE",
  "UNLISTED",
];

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
