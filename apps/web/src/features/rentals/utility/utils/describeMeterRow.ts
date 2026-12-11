import { formatManilaDate } from "@/shared/lib/format";
import type { IMeterReading, IMeterRow, MeterUtility } from "../types/utility";
import { USAGE_UNITS } from "./utilityLabels";

const READING = new Intl.NumberFormat("en-PH", { maximumFractionDigits: 2 });
const RATE = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

function formatMeterRate(rate: number) {
  return RATE.format(rate);
}

/** "120 kWh × ₱14.50" */
export function describeUsage(
  utility: MeterUtility,
  usage: number,
  rate: number,
) {
  return `${READING.format(usage)} ${USAGE_UNITS[utility]} × ${formatMeterRate(rate)}`;
}

/** "1,000 → 1,120 kWh · 120 kWh × ₱14.50" */
export function describeReading(
  utility: MeterUtility,
  reading: Pick<
    IMeterReading,
    "previousReading" | "currentReading" | "usage" | "rate"
  >,
) {
  const readings = `${READING.format(reading.previousReading)} → ${READING.format(reading.currentReading)} ${USAGE_UNITS[utility]}`;
  return `${readings} · ${describeUsage(utility, reading.usage, reading.rate)}`;
}

/** Why a saved reading has no bill, or null when it has one. */
export function describeUnbilled(row: IMeterRow) {
  if (!row.reading || row.bill) return null;
  if (!row.lease) {
    return `Not billed: no lease on ${formatManilaDate(row.reading.readOn)}.`;
  }
  return "No usage, so nothing to bill.";
}
