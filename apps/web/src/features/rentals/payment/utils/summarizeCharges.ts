import { toDateInput } from "@/shared/lib/calendarDate";
import { type IYearMonth, isDateInYearMonth } from "@/shared/lib/yearMonth";
import type { ChargeKind, ICharge } from "../types/payment";
import type { ChargeFilter } from "../types/paymentForm";

// Summed in centavos, so ₱0.10 + ₱0.20 is exactly ₱0.30.
function sumAmounts(amounts: number[]) {
  const cents = amounts.reduce(
    (total, amount) => total + Math.round(amount * 100),
    0,
  );
  return cents / 100;
}

interface IChargeTotals {
  billed: number;
  paid: number;
  balance: number;
}

interface IKindTotals extends IChargeTotals {
  kind: ChargeKind;
}

function totalCharges(charges: ICharge[]): IChargeTotals {
  return {
    billed: sumAmounts(charges.map((charge) => charge.amountDue)),
    paid: sumAmounts(charges.map((charge) => charge.amountPaid)),
    balance: sumAmounts(charges.map((charge) => charge.balance)),
  };
}

/**
 * Billed, paid and balance per kind of charge (in `kinds` order, only the
 * kinds present), and for all of them together.
 */
export function totalChargesByKind(
  charges: ICharge[],
  kinds: readonly ChargeKind[],
) {
  const rows: IKindTotals[] = kinds.flatMap((kind) => {
    const ofKind = charges.filter((charge) => charge.kind === kind);
    return ofKind.length > 0 ? [{ kind, ...totalCharges(ofKind) }] : [];
  });
  return { rows, total: totalCharges(charges) };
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

/** Leaves out the charges due in `month`. */
export function excludeChargesDueIn(charges: ICharge[], month: IYearMonth) {
  return charges.filter(
    (charge) => !isDateInYearMonth(toDateInput(charge.dueDate), month),
  );
}
