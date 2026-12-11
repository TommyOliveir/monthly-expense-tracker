import type { ManualUnitStatus, PropertyType } from "./property";

export interface IPropertyFormValues {
  name: string;
  type: PropertyType;
  addressLine: string;
  barangay: string;
  city: string;
  province: string;
  notes: string;
}

export type PropertyFormErrors = Partial<
  Record<keyof IPropertyFormValues, string>
>;

// Number fields stay strings while typing; an empty one means "not set".
export interface IUnitFormValues {
  label: string;
  status: ManualUnitStatus;
  floor: string;
  areaSqm: string;
  bedrooms: string;
  bathrooms: string;
  furnished: boolean;
  hasElectricMeter: boolean;
  hasWaterMeter: boolean;
  hasInternet: boolean;
  defaultMonthlyRent: string;
  defaultNightlyRate: string;
}

export type UnitFormErrors = Partial<Record<keyof IUnitFormValues, string>>;
