import type { IInternetRow, IMeterRow } from "../types/utility";

/**
 * The month's totals across meter readings and internet bills, added in
 * centavos so they don't drift. `toEnterCount` is what has no reading or
 * bill yet.
 */
export function summarizeUtilityRows(
  meterRows: IMeterRow[],
  internetRows: IInternetRow[],
) {
  let billedCentavos = 0;
  let collectedCentavos = 0;
  let toEnterCount = 0;
  const rows = [
    ...meterRows.map((row) => ({
      isEntered: row.reading !== null,
      bill: row.bill,
    })),
    ...internetRows.map((row) => ({
      isEntered: row.entry !== null,
      bill: row.bill,
    })),
  ];
  for (const row of rows) {
    if (!row.isEntered) toEnterCount += 1;
    if (row.bill) {
      billedCentavos += Math.round(row.bill.amountDue * 100);
      collectedCentavos += Math.round(row.bill.amountPaid * 100);
    }
  }
  return {
    billed: billedCentavos / 100,
    collected: collectedCentavos / 100,
    toEnterCount,
  };
}
