import { del, get, patch, post } from "@/shared/api/client";
import type {
  ICreateExpensePayload,
  IExpense,
  IExpenseFilters,
  IUpdateExpensePayload,
} from "../types/expense";

export function fetchExpenses(filters?: IExpenseFilters) {
  const params = new URLSearchParams();
  if (filters?.year) params.append("year", filters.year.toString());
  if (filters?.month) params.append("month", filters.month.toString());

  const queryString = params.toString();

  return get<IExpense[]>(queryString ? `/expense?${queryString}` : "/expense");
}

export function createExpense(payload: ICreateExpensePayload) {
  return post<IExpense, ICreateExpensePayload>("/expense", payload);
}

export function updateExpense(id: string, payload: IUpdateExpensePayload) {
  return patch<IExpense, IUpdateExpensePayload>(`/expense/${id}`, payload);
}

export function deleteExpense(id: string) {
  return del<{ id: string }>(`/expense/${id}`);
}
