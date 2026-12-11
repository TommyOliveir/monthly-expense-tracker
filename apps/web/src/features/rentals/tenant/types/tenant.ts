import type {
  IBookingSummary,
  TenantType,
} from "@/features/rentals/shared/types/booking";
import type {
  IBookingUnit,
  ILeaseWithUnit,
  IStayWithUnit,
} from "@/features/rentals/booking/types/booking";

export type GovIdType =
  | "PHILSYS"
  | "DRIVERS_LICENSE"
  | "PASSPORT"
  | "UMID"
  | "SSS"
  | "PRC"
  | "POSTAL"
  | "VOTERS"
  | "OTHER";

export interface ITenant {
  id: string;
  // Fixed once added: a tenant has leases, a guest short stays.
  type: TenantType;
  fullName: string;
  phone: string;
  email: string | null;
  govIdType: GovIdType | null;
  // Only the last 4 characters of the ID are ever stored.
  govIdLast4: string | null;
  notes: string | null;
}

export interface ITenantBooking extends IBookingSummary {
  unit: IBookingUnit;
}

export interface ITenantListItem extends ITenant {
  currentBooking: ITenantBooking | null;
  nextBooking: ITenantBooking | null;
}

export interface IEmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
}

export interface ITenantDetail extends ITenant {
  emergencyContacts: IEmergencyContact[];
  leases: ILeaseWithUnit[];
  stays: IStayWithUnit[];
}

// What an edit sends; the type can't change.
export type ITenantPayload = Omit<ITenant, "id" | "type">;

export interface ICreateTenantPayload extends ITenantPayload {
  type: TenantType;
}

export type IEmergencyContactPayload = Omit<IEmergencyContact, "id">;
