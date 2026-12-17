import { describe, expect, it, vi } from "vitest";
import { del } from "@/shared/api/client";
import { deleteCategory } from "./category";

vi.mock("@/shared/api/client", () => ({ del: vi.fn() }));

describe("category api", () => {
  it("should delete the category at its own URL", () => {
    deleteCategory("category-1");

    expect(del).toHaveBeenCalledWith("/category/category-1");
  });
});
