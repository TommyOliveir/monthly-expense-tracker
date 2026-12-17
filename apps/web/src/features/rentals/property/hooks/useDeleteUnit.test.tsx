import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { maintenanceKeys } from "@/features/rentals/maintenance/queries/maintenanceKeys";
import { deleteUnit } from "../api/property";
import { propertyKeys } from "../queries/propertyKeys";
import { useDeleteUnit } from "./useDeleteUnit";

vi.mock("../api/property", () => ({ deleteUnit: vi.fn() }));

describe("useDeleteUnit", () => {
  it("should refresh repairs, which are deleted with the unit", async () => {
    vi.mocked(deleteUnit).mockResolvedValue({ id: "unit-1" });
    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    queryClient.setQueryData(propertyKeys.lists(), []);
    queryClient.setQueryData(maintenanceKeys.requests(), []);
    const { result } = renderHook(() => useDeleteUnit(), { wrapper });

    const onSuccess = vi.fn();
    act(() => result.current.deleteUnit("unit-1", { onSuccess }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());

    expect(queryClient.getQueryState(propertyKeys.lists())?.isInvalidated).toBe(
      true,
    );
    expect(
      queryClient.getQueryState(maintenanceKeys.requests())?.isInvalidated,
    ).toBe(true);
  });
});
