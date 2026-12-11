import { get, post } from "@/shared/api/client";
import type {
  IBudgetSummary,
  IBudgetSummaryParams,
  ISetBudgetPayload,
} from "../types/budget";

export function fetchBudgetSummary({ month, year }: IBudgetSummaryParams) {
  return get<IBudgetSummary>(`/budget/summary?month=${month}&year=${year}`);
}

export function setBudget(payload: ISetBudgetPayload) {
  return post<IBudgetSummary, ISetBudgetPayload>("/budget", payload);
}
