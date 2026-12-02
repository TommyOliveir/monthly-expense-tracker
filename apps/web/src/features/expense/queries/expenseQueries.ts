import { del, get, patch, post } from "@/api/client";
import { ENDPOINTS } from "@/api/endpoints";
import {
  IExpense,
  ICreateExpensePayload,
  IExpenseFilters,
  IUpdateExpensePayload,
} from "@/features/expense/types/expense";

export const expenseQueries = {
  all: async (filters?: IExpenseFilters): Promise<IExpense[]> => {
    // Pass year/month query params if provided
    const params = new URLSearchParams();
    if (filters?.year) params.append("year", filters.year.toString());
    if (filters?.month) params.append("month", filters.month.toString());

    const queryString = params.toString();
    const endpoint = queryString
      ? `${ENDPOINTS.expenses.list}?${queryString}`
      : ENDPOINTS.expenses.list;

    return await get<IExpense[]>(endpoint);
  },

  create: async (payload: ICreateExpensePayload): Promise<IExpense> => {
    return await post<IExpense, ICreateExpensePayload>(
      ENDPOINTS.expenses.create ?? ENDPOINTS.expenses.list,
      payload,
    );
  },

  update: async (
    id: string,
    payload: IUpdateExpensePayload,
  ): Promise<IExpense> => {
    return await patch<IExpense, IUpdateExpensePayload>(
      ENDPOINTS.expenses.update(id),
      payload,
    );
  },

  delete: async (id: string): Promise<{ id: string }> => {
    return await del<{ id: string }>(ENDPOINTS.expenses.delete(id));
  },
};
