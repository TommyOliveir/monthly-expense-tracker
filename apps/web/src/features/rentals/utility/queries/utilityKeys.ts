import type { IYearMonth } from "@/shared/lib/yearMonth";

export const utilityKeys = {
  all: ["meter-readings"] as const,
  month: ({ year, month }: IYearMonth) =>
    [...utilityKeys.all, "month", year, month] as const,
};
