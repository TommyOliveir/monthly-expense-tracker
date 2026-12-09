import type { IBookingSummary } from "@/shared/types/booking";
import { formatManilaDate } from "./format";

/** "until Mar 11, 2027" for the current booking, "from Apr 1, 2027" for the next. */
export function describeBookingDates(
  booking: IBookingSummary,
  isCurrent: boolean,
) {
  if (!isCurrent) return `from ${formatManilaDate(booking.from)}`;
  if (!booking.to) return "open-ended lease";
  return booking.kind === "STAY"
    ? `checks out ${formatManilaDate(booking.to)}`
    : `until ${formatManilaDate(booking.to)}`;
}
