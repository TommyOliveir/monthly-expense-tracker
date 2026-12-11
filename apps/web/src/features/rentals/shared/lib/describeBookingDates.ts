import { formatManilaDate } from "@/shared/lib/format";
import type { IBookingSummary } from "@/features/rentals/shared/types/booking";

/** "until Mar 11, 2027" for the current booking, "from Apr 1, 2027" for the next. */
export function describeBookingDates(
  booking: IBookingSummary,
  isCurrent: boolean,
) {
  if (!isCurrent) return `from ${formatManilaDate(booking.from)}`;
  // Only a lease can be open-ended; its kind shows next to it.
  if (!booking.to) return "no end date";
  return booking.kind === "STAY"
    ? `checks out ${formatManilaDate(booking.to)}`
    : `until ${formatManilaDate(booking.to)}`;
}
