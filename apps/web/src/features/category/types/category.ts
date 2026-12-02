export interface ICategory {
  id: string;
  name: string;
  color: string;
  initial: string;
  isDefault: boolean;
  userId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ICreateCategoryPayload {
  name: string;
  color?: string;
  initial?: string;
  isDefault?: boolean;
}

export type IUpdateCategoryPayload = Partial<ICreateCategoryPayload>;

export type CategoryTone =
  "chart-1" | "chart-2" | "chart-3" | "chart-4" | "chart-5";

export interface ICategoryBreakdownItem {
  categoryId: string;
  name: string;
  total: number;
  /** Fraction of total spending, from 0 to 1. */
  share: number;
}
