import type { IExpenseWithCategory } from "@/features/expense/types/expense";

export interface IExpenseFormValues {
  name: string;
  amount: string;
  categoryId: string;
  date: string;
}

export type ExpenseFormField = keyof IExpenseFormValues;

export type ExpenseFormErrors = Partial<Record<ExpenseFormField, string>>;

export interface IExpenseDayGroup {
  /** Calendar date as "YYYY-MM-DD". */
  dateKey: string;
  label: string;
  total: number;
  expenses: IExpenseWithCategory[];
}
