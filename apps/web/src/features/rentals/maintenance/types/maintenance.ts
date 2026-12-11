import type { IBookingUnit } from "@/features/rentals/booking/types/booking";
import type { TenantType } from "@/features/rentals/shared/types/booking";

export type MaintenanceTrade =
  | "PLUMBER"
  | "ELECTRICIAN"
  | "AIRCON"
  | "CARPENTER"
  | "PAINTER"
  | "GENERAL"
  | "OTHER";

export type MaintenanceStatus =
  "OPEN" | "ASSIGNED" | "IN_PROGRESS" | "DONE" | "CANCELLED";

export type MaintenancePriority = "LOW" | "NORMAL" | "URGENT";

export interface IMaintenancePerson {
  id: string;
  name: string;
  phone: string;
  trade: MaintenanceTrade;
  notes: string | null;
  // Inactive people keep their history but take no new work.
  isActive: boolean;
  openRequestCount: number;
}

// Dates are calendar dates sent as UTC midnight ("2027-03-05T00:00:00.000Z").
export interface IMaintenanceRequest {
  id: string;
  title: string;
  description: string | null;
  status: MaintenanceStatus;
  priority: MaintenancePriority;
  reportedOn: string;
  scheduledOn: string | null;
  completedOn: string | null;
  // What the repair cost the owner, and when they paid it.
  cost: number | null;
  costPaidOn: string | null;
  // The charge that bills it to the tenant, once billed.
  chargeId: string | null;
  unit: IBookingUnit;
  // The tenant or guest who reported it.
  tenant: {
    id: string;
    type: TenantType;
    fullName: string;
    phone: string;
  } | null;
  assignee: Pick<IMaintenancePerson, "id" | "name" | "phone" | "trade"> | null;
}

// Dates in payloads are "YYYY-MM-DD"; null clears a field.
export interface IMaintenanceRequestPayload {
  unitId: string;
  title: string;
  description: string | null;
  priority: MaintenancePriority;
  reportedOn: string;
  scheduledOn: string | null;
  cost: number | null;
  costPaidOn: string | null;
  tenantId: string | null;
  assigneeId: string | null;
}

// A request stays on its unit.
export type IUpdateMaintenanceRequestPayload = Omit<
  IMaintenanceRequestPayload,
  "unitId"
>;

export interface IMaintenanceStatusPayload {
  status: MaintenanceStatus;
  // For DONE; defaults to today in Manila.
  completedOn?: string;
}

export interface IBillMaintenancePayload {
  amount: number;
  dueDate: string;
  description: string;
}

export interface IMaintenancePersonPayload {
  name: string;
  phone: string;
  trade: MaintenanceTrade;
  notes: string | null;
}

export interface IUpdateMaintenancePersonPayload extends Partial<IMaintenancePersonPayload> {
  isActive?: boolean;
}
