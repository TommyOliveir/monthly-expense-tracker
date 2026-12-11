import type { IYearMonth } from "@/shared/lib/yearMonth";

// Meter readings and internet bills share one root, so payments refresh
// both bills' status with `utilityKeys.all`.
export const utilityKeys = {
  all: ["utilities"] as const,
  meterMonth: ({ year, month }: IYearMonth) =>
    [...utilityKeys.all, "meter-readings", year, month] as const,
  internetMonth: ({ year, month }: IYearMonth) =>
    [...utilityKeys.all, "internet-bills", year, month] as const,
};
