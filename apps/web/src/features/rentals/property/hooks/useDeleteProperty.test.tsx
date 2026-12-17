import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { maintenanceKeys } from "@/features/rentals/maintenance/queries/maintenanceKeys";
import { deleteProperty, fetchProperty } from "../api/property";
import { propertyKeys } from "../queries/propertyKeys";
import { makeProperty } from "../test-fixtures/propertyFixtures";
import { useDeleteProperty } from "./useDeleteProperty";
import { useProperty } from "./useProperty";

vi.mock("../api/property", () => ({
  fetchProperty: vi.fn(),
  deleteProperty: vi.fn(),
}));

describe("useDeleteProperty", () => {
  it("should not refetch the deleted property while its page is still open", async () => {
    vi.mocked(fetchProperty).mockResolvedValue(makeProperty());
    vi.mocked(deleteProperty).mockResolvedValue({ id: "property-1" });
    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    // The detail page: it shows the property and deletes it.
    const { result, unmount } = renderHook(
      () => ({ ...useProperty("property-1"), ...useDeleteProperty() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.property).toBeDefined());

    const onSuccess = vi.fn();
    act(() => result.current.deleteProperty("property-1", { onSuccess }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());

    expect(fetchProperty).toHaveBeenCalledTimes(1);
    expect(result.current.property).toBeDefined();
    // Leaving the page drops the deleted property from the cache.
    unmount();
    expect(
      queryClient.getQueryCache().find({
        queryKey: propertyKeys.detail("property-1"),
      }),
    ).toBeUndefined();
  });

  it("should refresh repairs, which are deleted with the property's units", async () => {
    vi.mocked(deleteProperty).mockResolvedValue({ id: "property-1" });
    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    queryClient.setQueryData(maintenanceKeys.requests(), []);
    const { result } = renderHook(() => useDeleteProperty(), { wrapper });

    const onSuccess = vi.fn();
    act(() => result.current.deleteProperty("property-1", { onSuccess }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());

    expect(
      queryClient.getQueryState(maintenanceKeys.requests())?.isInvalidated,
    ).toBe(true);
  });
});
