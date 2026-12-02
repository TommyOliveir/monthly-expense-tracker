import { IBudgetSummaryParams } from "@/features/budget/types/budget";

export const budgetKeys = {
  all: ["budget"] as const,

  summary: () => [...budgetKeys.all, "summary"] as const,

  summaryByMonth: (params: IBudgetSummaryParams) =>
    [...budgetKeys.summary(), params] as const,
};
