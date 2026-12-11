import type { IBookingUnit } from "@/features/rentals/booking/types/booking";
import type { IMeterRow } from "../types/utility";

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

/** The month's totals, added in centavos so they don't drift. */
export function summarizeMeterRows(rows: IMeterRow[]) {
  let billedCentavos = 0;
  let collectedCentavos = 0;
  let unreadCount = 0;
  for (const row of rows) {
    if (!row.reading) unreadCount += 1;
    if (row.bill) {
      billedCentavos += Math.round(row.bill.amountDue * 100);
      collectedCentavos += Math.round(row.bill.amountPaid * 100);
    }
  }
  return {
    billed: billedCentavos / 100,
    collected: collectedCentavos / 100,
    unreadCount,
  };
}
