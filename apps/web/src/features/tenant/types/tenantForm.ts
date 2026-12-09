import type { GovIdType } from "./tenant";

export interface ITenantFormValues {
  fullName: string;
  phone: string;
  email: string;
  // Empty means "no ID on file".
  govIdType: GovIdType | "";
  govIdLast4: string;
  notes: string;
}

export type TenantFormErrors = Partial<Record<keyof ITenantFormValues, string>>;

export interface IEmergencyContactFormValues {
  name: string;
  relationship: string;
  phone: string;
}

export type EmergencyContactFormErrors = Partial<
  Record<keyof IEmergencyContactFormValues, string>
>;
