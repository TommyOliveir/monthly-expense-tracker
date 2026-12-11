import type { IBookingSummary } from "@/features/rentals/shared/types/booking";

export type PropertyType = "CONDO" | "HOUSE" | "APARTMENT" | "ROOM";

// Set by hand. The API reports OCCUPIED instead while a lease or stay covers
// today.
export type ManualUnitStatus = "VACANT" | "MAINTENANCE" | "UNLISTED";

export type UnitStatus = ManualUnitStatus | "OCCUPIED";

export interface IUnit {
  id: string;
  propertyId: string;
  label: string;
  floor: number | null;
  areaSqm: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  furnished: boolean;
  // Its own sub-meters, read and billed on the Utilities page.
  hasElectricMeter: boolean;
  hasWaterMeter: boolean;
  // Internet the owner provides, billed monthly on the Utilities page.
  hasInternet: boolean;
  status: UnitStatus;
  // What the owner set; `status` shows OCCUPIED over it.
  manualStatus: ManualUnitStatus;
  defaultMonthlyRent: number | null;
  defaultNightlyRate: number | null;
  currentBooking: IBookingSummary | null;
  nextBooking: IBookingSummary | null;
  // Repairs not done or cancelled yet; they don't change the status.
  openRepairs: number;
}

export interface IProperty {
  id: string;
  name: string;
  type: PropertyType;
  addressLine: string;
  barangay: string | null;
  city: string;
  province: string;
  notes: string | null;
  units: IUnit[];
}

export interface IPropertyPayload {
  name: string;
  type: PropertyType;
  addressLine: string;
  barangay: string | null;
  city: string;
  province: string;
  notes: string | null;
}

export interface IUnitPayload extends Omit<
  IUnit,
  | "id"
  | "propertyId"
  | "status"
  | "manualStatus"
  | "currentBooking"
  | "nextBooking"
  | "openRepairs"
> {
  status: ManualUnitStatus;
}
