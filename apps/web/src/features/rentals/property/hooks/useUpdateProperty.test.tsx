import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { maintenanceKeys } from "@/features/rentals/maintenance/queries/maintenanceKeys";
import { chargeKeys } from "@/features/rentals/payment/queries/chargeKeys";
import { tenantKeys } from "@/features/rentals/tenant/queries/tenantKeys";
import { updateProperty } from "../api/property";
import { propertyKeys } from "../queries/propertyKeys";
import { makeProperty } from "../test-fixtures/propertyFixtures";
import type { IPropertyPayload } from "../types/property";
import { useUpdateProperty } from "./useUpdateProperty";

vi.mock("../api/property", () => ({ updateProperty: vi.fn() }));

const PAYLOAD: IPropertyPayload = {
  name: "Lafayette Park Square",
  type: "CONDO",
  addressLine: "Lopez Jaena St",
  barangay: null,
  city: "Iloilo City",
  province: "Iloilo",
  notes: null,
};

describe("useUpdateProperty", () => {
  it("should refresh the pages that show the property's name", async () => {
    vi.mocked(updateProperty).mockResolvedValue(makeProperty());
    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    queryClient.setQueryData(propertyKeys.lists(), []);
    queryClient.setQueryData(tenantKeys.lists(), []);
    queryClient.setQueryData(chargeKeys.due(), []);
    queryClient.setQueryData(maintenanceKeys.requests(), []);
    const { result } = renderHook(() => useUpdateProperty(), { wrapper });

    const onSuccess = vi.fn();
    act(() =>
      result.current.updateProperty(
        { id: "property-1", payload: PAYLOAD },
        { onSuccess },
      ),
    );
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());

    expect(queryClient.getQueryState(propertyKeys.lists())?.isInvalidated).toBe(
      true,
    );
    expect(queryClient.getQueryState(tenantKeys.lists())?.isInvalidated).toBe(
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
