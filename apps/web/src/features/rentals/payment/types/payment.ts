import type { IBookingUnit } from "@/features/rentals/booking/types/booking";
import type { BookingKind } from "@/features/rentals/shared/types/booking";

// ELECTRICITY and WATER come from sub-meter readings, INTERNET from the
// month's internet bill (all on the Utilities page).
export type ChargeKind =
  "RENT" | "DEPOSIT" | "STAY" | "ELECTRICITY" | "WATER" | "INTERNET" | "OTHER";

// OVERDUE: not fully paid after its due date (Manila time).
export type ChargeStatus = "PAID" | "PARTIAL" | "UNPAID" | "OVERDUE";

export type PaymentMethod =
  "CASH" | "GCASH" | "MAYA" | "BANK_TRANSFER" | "CHECK" | "OTHER";

// Dates are calendar dates sent as UTC midnight ("2027-03-05T00:00:00.000Z").
export interface IPayment {
  id: string;
  chargeId: string;
  amount: number;
  paidOn: string;
  method: PaymentMethod;
  reference: string | null;
  notes: string | null;
}

// The lease or stay a charge belongs to, with who owes it and where.
export interface IChargeBooking {
  kind: BookingKind;
  id: string;
  from: string;
  to: string | null;
  tenant: { id: string; fullName: string };
  unit: IBookingUnit;
}

export interface ICharge {
  id: string;
  kind: ChargeKind;
  // What an OTHER charge is for, or a utility bill's readings; null for
  // rent, deposits and stays.
  description: string | null;
  // The month a RENT, ELECTRICITY, WATER or INTERNET charge pays for.
  periodYear: number | null;
  periodMonth: number | null;
  dueDate: string;
  leaseId: string | null;
  stayId: string | null;
  amountDue: number;
  amountPaid: number;
  balance: number;
  status: ChargeStatus;
  booking: IChargeBooking;
  payments: IPayment[];
}

// One of the latest payments received (GET /payments/recent), with what it
// paid for and who paid it.
export interface IRecentPayment extends IPayment {
  charge: Pick<
    ICharge,
    "id" | "kind" | "description" | "periodYear" | "periodMonth" | "booking"
  >;
}

// A bill added by hand belongs to one lease or one stay.
export type ChargeParent = { leaseId: string } | { stayId: string };

// Dates in payloads are "YYYY-MM-DD".
export type IChargePayload = ChargeParent & {
  description: string;
  amount: number;
  dueDate: string;
};

export interface IUpdateChargePayload {
  description: string;
  amount: number;
  dueDate: string;
}

export interface IPaymentPayload {
  amount: number;
  paidOn: string;
  method: PaymentMethod;
  reference: string | null;
  notes: string | null;
}
