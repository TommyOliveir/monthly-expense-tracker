import { isCalendarDate } from "@/shared/lib/calendarDate";
import { formatMonthLabel } from "@/shared/lib/format";
import { getNextRentDate } from "./meterReadingForm";

// "Shows on Payments under January 2027." for a "YYYY-MM-DD" due date.
export function describePaymentsMonth(dueDate: string) {
  const [year, month] = dueDate.split("-").map(Number);
  return `Shows on Payments under ${formatMonthLabel({ year, month })}.`;
}

/**
 * The hint under a bill's due date: whether it goes with the next rent after
 * `from` (the reading or bill day), and which Payments month lists it.
 */
export function describeDueDate(
  dueDate: string,
  from: string,
  rentDay: number,
) {
  if (!isCalendarDate(dueDate)) return undefined;
  const where = describePaymentsMonth(dueDate);
  return isCalendarDate(from) && dueDate === getNextRentDate(from, rentDay)
    ? `With the next rent. ${where}`
    : where;
}
