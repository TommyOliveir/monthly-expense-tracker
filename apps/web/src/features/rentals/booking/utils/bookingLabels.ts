import { toDateInput } from "@/shared/lib/calendarDate";
import type { ILease, StaySource } from "../types/booking";

export const STAY_SOURCE_LABELS: Record<StaySource, string> = {
  DIRECT: "Direct",
  AIRBNB: "Airbnb",
  BOOKING: "Booking.com",
  OTHER: "Other",
};

export type LeaseState =
  "UPCOMING" | "CURRENT" | "EXPIRED" | "ENDED" | "TERMINATED";

export const LEASE_STATE_LABELS: Record<LeaseState, string> = {
  UPCOMING: "Upcoming",
  CURRENT: "Current",
  // Past its end date but not closed yet: the owner should end it.
  EXPIRED: "Past end date",
  ENDED: "Ended",
  TERMINATED: "Ended early",
};

/** Where a lease stands today, for its badge and actions. */
export function getLeaseState(
  lease: Pick<ILease, "status" | "startDate" | "endDate">,
  today: string,
): LeaseState {
  if (lease.status !== "ACTIVE") return lease.status;
  if (toDateInput(lease.startDate) > today) return "UPCOMING";
  if (lease.endDate && toDateInput(lease.endDate) < today) return "EXPIRED";
  return "CURRENT";
}
