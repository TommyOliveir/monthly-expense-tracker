import type { IBookingUnit } from "@/features/rentals/booking/types/booking";
import type { IInternetRow, IMeterRow } from "../types/utility";

interface IPropertyMeters {
  property: IBookingUnit["property"];
  rows: IMeterRow[];
}

/** Rows grouped by property, in the order the API sorted them. */
export function groupMeterRowsByProperty(rows: IMeterRow[]) {
  const groups: IPropertyMeters[] = [];
  for (const row of rows) {
    const group = groups.find(
      (candidate) => candidate.property.id === row.unit.property.id,
    );
    if (group) {
      group.rows.push(row);
    } else {
      groups.push({ property: row.unit.property, rows: [row] });
    }
  }
  return groups;
}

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
