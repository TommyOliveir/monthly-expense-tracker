import { del, get, patch, post } from "@/shared/api/client";
import type {
  ICategory,
  ICreateCategoryPayload,
  IUpdateCategoryPayload,
} from "../types/category";

export function fetchCategories() {
  return get<ICategory[]>("/category");
}
// all: async (userId?: string): Promise<Category[]> => {
//   // If userId is provided, pass it as a query parameter
//   const endpoint = userId
//     ? `${ENDPOINTS.categories.list}?userId=${userId}`
//     : ENDPOINTS.categories.list;

// return await get<Category[]>(endpoint);
// },

export function createCategory(payload: ICreateCategoryPayload) {
  return post<ICategory, ICreateCategoryPayload>("/category", payload);
}

export function deleteCategory(id: string) {
  return del<void>(`/category/delete/${id}`);
}

export function updateCategory(id: string, payload: IUpdateCategoryPayload) {
  return patch<ICategory, IUpdateCategoryPayload>(`/category/${id}`, payload);
}
