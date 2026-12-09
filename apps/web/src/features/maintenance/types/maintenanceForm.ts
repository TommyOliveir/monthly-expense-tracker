import type { MaintenancePriority, MaintenanceTrade } from "./maintenance";

// Every field stays a string while typing; an empty one means "not set".
export interface IRequestFormValues {
  unitId: string;
  title: string;
  description: string;
  priority: MaintenancePriority;
  reportedOn: string;
  scheduledOn: string;
  cost: string;
  costPaidOn: string;
  tenantId: string;
  assigneeId: string;
}

export type RequestFormErrors = Partial<
  Record<keyof IRequestFormValues, string>
>;

export interface IPersonFormValues {
  name: string;
  phone: string;
  trade: MaintenanceTrade;
  notes: string;
}

export type PersonFormErrors = Partial<Record<keyof IPersonFormValues, string>>;

export interface IBillFormValues {
  amount: string;
  dueDate: string;
  description: string;
}

export type BillFormErrors = Partial<Record<keyof IBillFormValues, string>>;
