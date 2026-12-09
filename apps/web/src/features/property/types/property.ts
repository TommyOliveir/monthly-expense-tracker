export type PropertyType = "CONDO" | "HOUSE" | "APARTMENT" | "ROOM";

export type UnitStatus = "VACANT" | "OCCUPIED" | "MAINTENANCE" | "UNLISTED";

export interface IUnit {
  id: string;
  propertyId: string;
  label: string;
  floor: number | null;
  areaSqm: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  furnished: boolean;
  status: UnitStatus;
  defaultMonthlyRent: number | null;
  defaultNightlyRate: number | null;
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

export type IUnitPayload = Omit<IUnit, "id" | "propertyId">;
