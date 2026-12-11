import { countNights, toDateInput } from "@/shared/lib/calendarDate";
import { formatManilaDate, formatMonthLabel } from "@/shared/lib/format";
import type {
  ChargeKind,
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

// In the order the totals table lists them.
export const CHARGE_KIND_LABELS: Record<ChargeKind, string> = {
  RENT: "Rent",
  STAY: "Stay",
  DEPOSIT: "Deposit",
  ELECTRICITY: "Electricity",
  WATER: "Water",
  INTERNET: "Internet",
  OTHER: "Other bills",
};

export const CHARGE_STATUS_LABELS: Record<ChargeStatus, string> = {
  PAID: "Paid",
  PARTIAL: "Partly paid",
  UNPAID: "Unpaid",
  OVERDUE: "Late",
};

/**
 * "Rent · March 2027", "Electricity · March 2027", "Security deposit",
 * "Stay · Feb 12 – Feb 15, 2027"
 */
export function describeCharge(
  charge: Pick<
    ICharge,
    "kind" | "description" | "periodYear" | "periodMonth" | "booking"
  >,
) {
  const period = formatMonthLabel({
    year: charge.periodYear ?? 0,
    month: charge.periodMonth ?? 1,
  });
  switch (charge.kind) {
    case "RENT":
      return `Rent · ${period}`;
    case "ELECTRICITY":
      return `Electricity · ${period}`;
    case "WATER":
      return `Water · ${period}`;
    case "INTERNET":
      return `Internet · ${period}`;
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

// The same week as `GET /charges/due`.
const DUE_SOON_DAYS = 7;

function describeDaysLeft(days: number) {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

/**
 * "Due Mar 5, 2027", or "Due in 3 days · Mar 5, 2027" while it is unpaid and
 * due within a week. `today` is Manila's date as "YYYY-MM-DD".
 */
export function describeDueDate(
  charge: Pick<ICharge, "dueDate" | "status">,
  today: string,
) {
  const date = formatManilaDate(charge.dueDate);
  if (charge.status === "PAID" || charge.status === "OVERDUE") {
    return `Due ${date}`;
  }
  const days = countNights(today, toDateInput(charge.dueDate));
  if (days < 0 || days > DUE_SOON_DAYS) return `Due ${date}`;
  return `Due ${describeDaysLeft(days)} · ${date}`;
}

/** "GCash · ref 1234 567 890" */
export function describePayment(
  payment: Pick<IPayment, "method" | "reference">,
) {
  const method = PAYMENT_METHOD_LABELS[payment.method];
  return payment.reference ? `${method} · ref ${payment.reference}` : method;
}
