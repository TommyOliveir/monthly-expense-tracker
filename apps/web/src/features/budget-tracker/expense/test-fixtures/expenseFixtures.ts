import { makeCategory } from "@/features/budget-tracker/category/test-fixtures/categoryFixtures";
import type { IExpenseWithCategory } from "../types/expense";

export function makeExpense(
  overrides: Partial<IExpenseWithCategory> = {},
): IExpenseWithCategory {
  const category = overrides.category ?? makeCategory();
  return {
    id: "exp-1",
    name: "Lunch",
    amount: 12.5,
    categoryId: category.id,
    date: "2026-11-02T00:00:00.000Z",
    createdAt: "2026-11-02T08:00:00.000Z",
    ...overrides,
    category,
  };
}
