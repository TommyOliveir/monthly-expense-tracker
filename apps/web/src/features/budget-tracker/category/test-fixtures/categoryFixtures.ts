import type { ICategory } from "../types/category";

export function makeCategory(overrides: Partial<ICategory> = {}): ICategory {
  return {
    id: "cat-food",
    name: "Food",
    color: "#c96f4a",
    initial: "F",
    isDefault: false,
    userId: "user-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}
