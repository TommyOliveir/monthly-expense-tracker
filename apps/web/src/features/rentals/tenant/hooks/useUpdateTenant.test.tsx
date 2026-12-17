import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { maintenanceKeys } from "@/features/rentals/maintenance/queries/maintenanceKeys";
import { chargeKeys } from "@/features/rentals/payment/queries/chargeKeys";
import { propertyKeys } from "@/features/rentals/property/queries/propertyKeys";
import { updateTenant } from "../api/tenant";
import { tenantKeys } from "../queries/tenantKeys";
import { makeTenant } from "../test-fixtures/tenantFixtures";
import type { ITenantPayload } from "../types/tenant";
import { useUpdateTenant } from "./useUpdateTenant";

vi.mock("../api/tenant", () => ({ updateTenant: vi.fn() }));

const PAYLOAD: ITenantPayload = {
  fullName: "Maria Dela Cruz",
  phone: "0917 123 4567",
  email: "maria@example.com",
  govIdType: "PASSPORT",
  govIdLast4: "567A",
  notes: null,
};

describe("useUpdateTenant", () => {
  it("should refresh the pages that show the tenant's name", async () => {
    vi.mocked(updateTenant).mockResolvedValue(makeTenant());
    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    queryClient.setQueryData(tenantKeys.lists(), []);
    queryClient.setQueryData(propertyKeys.lists(), []);
    queryClient.setQueryData(chargeKeys.due(), []);
    queryClient.setQueryData(maintenanceKeys.requests(), []);
    const { result } = renderHook(() => useUpdateTenant(), { wrapper });

    const onSuccess = vi.fn();
    act(() =>
      result.current.updateTenant(
        { id: "tenant-1", payload: PAYLOAD },
        { onSuccess },
      ),
    );
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());

    expect(queryClient.getQueryState(tenantKeys.lists())?.isInvalidated).toBe(
      true,
    );
    expect(queryClient.getQueryState(propertyKeys.lists())?.isInvalidated).toBe(
      true,
    );
    expect(queryClient.getQueryState(chargeKeys.due())?.isInvalidated).toBe(
      true,
    );
    expect(
      queryClient.getQueryState(maintenanceKeys.requests())?.isInvalidated,
    ).toBe(true);
  });
});
