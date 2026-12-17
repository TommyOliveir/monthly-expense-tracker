import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { maintenanceKeys } from "@/features/rentals/maintenance/queries/maintenanceKeys";
import { deleteTenant } from "../api/tenant";
import { tenantKeys } from "../queries/tenantKeys";
import { useDeleteTenant } from "./useDeleteTenant";

vi.mock("../api/tenant", () => ({ deleteTenant: vi.fn() }));

describe("useDeleteTenant", () => {
  it("should refresh repairs the tenant reported", async () => {
    vi.mocked(deleteTenant).mockResolvedValue({ id: "tenant-1" });
    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    queryClient.setQueryData(tenantKeys.lists(), []);
    queryClient.setQueryData(maintenanceKeys.requests(), []);
    const { result } = renderHook(() => useDeleteTenant(), { wrapper });

    const onSuccess = vi.fn();
    act(() => result.current.deleteTenant("tenant-1", { onSuccess }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());

    expect(queryClient.getQueryState(tenantKeys.lists())?.isInvalidated).toBe(
      true,
    );
    expect(
      queryClient.getQueryState(maintenanceKeys.requests())?.isInvalidated,
    ).toBe(true);
  });
});
