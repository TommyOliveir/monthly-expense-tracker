import { getManilaToday, toDateInput } from "@/shared/lib/calendarDate";
import { formatManilaDate } from "@/shared/lib/format";
import type { IUtilityLease } from "../types/utility";

/**
 * The day a new reading or bill starts on: the month's default, or the last
 * day of a tenant who moved out before it, so they are still billed.
 */
export function getSuggestedEntryDay(
  lease: IUtilityLease | null,
  suggested: string,
) {
  const day = toDateInput(suggested);
  if (!lease?.lastDay) return day;
  const lastDay = toDateInput(lease.lastDay);
  return lastDay < day ? lastDay : day;
}

/** The row's lease if it still covers `day` ("YYYY-MM-DD"), else null. */
export function getLeaseOnDay(lease: IUtilityLease | null, day: string) {
  if (!lease) return null;
  if (lease.lastDay && day > toDateInput(lease.lastDay)) return null;
  return lease;
}

/** "lease ended Apr 3, 2027" once the lease is over, else null. */
export function describeLeaseEnded(
  lease: IUtilityLease,
  today: string = getManilaToday(),
) {
  if (!lease.lastDay || toDateInput(lease.lastDay) >= today) return null;
  return `lease ended ${formatManilaDate(lease.lastDay)}`;
}
