import type { IYearMonth } from "@/shared/lib/yearMonth";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  summary: ({ year, month }: IYearMonth) =>
    [...dashboardKeys.all, "summary", year, month] as const,
};
