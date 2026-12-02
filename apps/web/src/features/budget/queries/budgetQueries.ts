// src/queries/budgetQueries.ts
import { get, post } from "@/api/client";
import { ENDPOINTS } from "@/api/endpoints";
import {
  IBudgetSummaryParams,
  IBudgetSummary,
  ISetBudgetPayload,
} from "@/features/budget/types/budget";

export const budgetQueries = {
  summary: async ({
    month,
    year,
  }: IBudgetSummaryParams): Promise<IBudgetSummary> => {
    return await get<IBudgetSummary>(
      `${ENDPOINTS.budget.summary}?month=${month}&year=${year}`,
    );
  },

  setBudget: async (payload: ISetBudgetPayload): Promise<IBudgetSummary> => {
    return await post<IBudgetSummary, ISetBudgetPayload>(
      ENDPOINTS.budget.set,
      payload,
    );
  },
};
