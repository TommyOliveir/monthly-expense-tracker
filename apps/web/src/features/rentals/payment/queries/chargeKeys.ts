import type { IYearMonth } from "@/shared/lib/yearMonth";

export const chargeKeys = {
  all: ["charges"] as const,
  month: ({ year, month }: IYearMonth) =>
    [...chargeKeys.all, "month", year, month] as const,
  due: () => [...chargeKeys.all, "due"] as const,
  // Under `all`, so recording or deleting a payment refreshes it.
  recentPayments: () => [...chargeKeys.all, "recent-payments"] as const,
  lease: (leaseId: string) => [...chargeKeys.all, "lease", leaseId] as const,
  stay: (stayId: string) => [...chargeKeys.all, "stay", stayId] as const,
};
