import { ICategory } from "@/features/budget-tracker/category/types/category";

export interface IExpense {
  id: string;
  name: string;
  amount: number;
  categoryId: string;
  method?: string;
  date?: string;
  createdAt?: string;
}

// Shape returned when the API includes the category relation (e.g. budget summary)
export interface IExpenseWithCategory extends IExpense {
  category: ICategory;
}

export interface ICreateExpensePayload {
  name: string;
  amount: number;
  categoryId: string;
  method?: string;
  date?: string;
}

// Only the fields that changed are sent.
export type IUpdateExpensePayload = Partial<ICreateExpensePayload>;

export interface IExpenseFilters {
  year?: number;
  month?: number;
}
