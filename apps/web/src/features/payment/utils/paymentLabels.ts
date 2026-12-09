import { formatManilaDate, formatMonthLabel } from "@/shared/lib/format";
import type {
  ChargeStatus,
  ICharge,
  IPayment,
  PaymentMethod,
} from "../types/payment";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  GCASH: "GCash",
  MAYA: "Maya",
  BANK_TRANSFER: "Bank transfer",
  CHECK: "Check",
  OTHER: "Other",
};

export const PAYMENT_METHODS = Object.keys(
  PAYMENT_METHOD_LABELS,
) as PaymentMethod[];

export const CHARGE_STATUS_LABELS: Record<ChargeStatus, string> = {
  PAID: "Paid",
  PARTIAL: "Partly paid",
  UNPAID: "Unpaid",
  OVERDUE: "Overdue",
};

/** "Rent · March 2027", "Security deposit", "Stay · Feb 12 – Feb 15, 2027" */
export function describeCharge(
  charge: Pick<
    ICharge,
    "kind" | "description" | "periodYear" | "periodMonth" | "booking"
  >,
) {
  switch (charge.kind) {
    case "RENT":
      return `Rent · ${formatMonthLabel({
        year: charge.periodYear ?? 0,
        month: charge.periodMonth ?? 1,
      })}`;
    case "DEPOSIT":
      return "Security deposit";
    case "STAY": {
      const { from, to } = charge.booking;
      return to
        ? `Stay · ${formatManilaDate(from)} – ${formatManilaDate(to)}`
        : `Stay · from ${formatManilaDate(from)}`;
    }
    case "OTHER":
      return charge.description ?? "Other charge";
  }
}

/** "GCash · ref 1234 567 890" */
export function describePayment(
  payment: Pick<IPayment, "method" | "reference">,
) {
  const method = PAYMENT_METHOD_LABELS[payment.method];
  return payment.reference ? `${method} · ref ${payment.reference}` : method;
}
