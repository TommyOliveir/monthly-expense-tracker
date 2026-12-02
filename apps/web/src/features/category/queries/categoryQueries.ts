import { del, get, patch, post } from "@/api/client";
import { ENDPOINTS } from "@/api/endpoints";
import {
  ICategory,
  ICreateCategoryPayload,
  IUpdateCategoryPayload,
} from "@/features/category/types/category";

export const categoryQueries = {
  all: async (): Promise<ICategory[]> => {
    return await get<ICategory[]>(ENDPOINTS.categories.list);
  },
  // all: async (userId?: string): Promise<Category[]> => {
  //   // If userId is provided, pass it as a query parameter
  //   const endpoint = userId
  //     ? `${ENDPOINTS.categories.list}?userId=${userId}`
  //     : ENDPOINTS.categories.list;

  // return await get<Category[]>(endpoint);
  // },
  create: async (payload: ICreateCategoryPayload): Promise<ICategory> => {
    return await post<ICategory, ICreateCategoryPayload>(
      ENDPOINTS.categories.create ?? ENDPOINTS.categories.list,
      payload,
    );
  },
  delete: async (id: string): Promise<void> => {
    return await del<void>(
      ENDPOINTS.categories.delete
        ? ENDPOINTS.categories.delete(id)
        : `${ENDPOINTS.categories.list}/${id}`,
    );
  },
  update: async (
    id: string,
    payload: IUpdateCategoryPayload,
  ): Promise<ICategory> => {
    return await patch<ICategory, IUpdateCategoryPayload>(
      ENDPOINTS.categories.update(id),
      payload,
    );
  },
};
