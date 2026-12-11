import { IExpenseWithCategory } from "@/features/budget-tracker/expense/types/expense";

export interface IBudgetSummaryParams {
  month: number;
  year: number;
}

// Extend IBudgetSummaryParams to avoid repeating month and year
export interface ISetBudgetPayload extends IBudgetSummaryParams {
  amount: number;
}

export interface IBudgetSummary extends IBudgetSummaryParams {
  budget: number;
  totalSpent: number;
  remaining: number;
  expenses: IExpenseWithCategory[];
}

export type BudgetStatus = "unset" | "on-track" | "near-limit" | "over";
