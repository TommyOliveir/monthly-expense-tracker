import type { PaymentMethod } from "./payment";

// Every field stays a string while typing.
export interface IPaymentFormValues {
  amount: string;
  paidOn: string;
  method: PaymentMethod;
  reference: string;
  notes: string;
}

export type PaymentFormErrors = Partial<
  Record<keyof IPaymentFormValues | "receipt", string>
>;

export interface IChargeFormValues {
  description: string;
  amount: string;
  dueDate: string;
}

export type ChargeFormErrors = Partial<Record<keyof IChargeFormValues, string>>;

// The status filter on the payments page.
export type ChargeFilter = "ALL" | "UNPAID" | "OVERDUE" | "PAID";
