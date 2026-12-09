import type { ICharge } from "../types/payment";
import type { ChargeFilter } from "../types/paymentForm";

// Summed in centavos, so ₱0.10 + ₱0.20 is exactly ₱0.30.
function sumAmounts(amounts: number[]) {
  const cents = amounts.reduce(
    (total, amount) => total + Math.round(amount * 100),
    0,
  );
  return cents / 100;
}

/** The month's totals: billed, received so far, and still to collect. */
export function summarizeCharges(charges: ICharge[]) {
  return {
    expected: sumAmounts(charges.map((charge) => charge.amountDue)),
    collected: sumAmounts(charges.map((charge) => charge.amountPaid)),
    outstanding: sumAmounts(charges.map((charge) => charge.balance)),
    overdueCount: charges.filter((charge) => charge.status === "OVERDUE")
      .length,
  };
}

export function filterCharges(charges: ICharge[], filter: ChargeFilter) {
  switch (filter) {
    case "ALL":
      return charges;
    case "PAID":
      return charges.filter((charge) => charge.status === "PAID");
    case "OVERDUE":
      return charges.filter((charge) => charge.status === "OVERDUE");
    case "UNPAID":
      return charges.filter((charge) => charge.status !== "PAID");
  }
}
