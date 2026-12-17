import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { maintenanceKeys } from "@/features/rentals/maintenance/queries/maintenanceKeys";
import { chargeKeys } from "@/features/rentals/payment/queries/chargeKeys";
import { tenantKeys } from "@/features/rentals/tenant/queries/tenantKeys";
import { updateUnit } from "../api/property";
import { propertyKeys } from "../queries/propertyKeys";
import { makeUnit } from "../test-fixtures/propertyFixtures";
import type { IUnitPayload } from "../types/property";
import { useUpdateUnit } from "./useUpdateUnit";

vi.mock("../api/property", () => ({ updateUnit: vi.fn() }));

const PAYLOAD: IUnitPayload = {
  label: "12B",
  floor: 12,
  areaSqm: 28.5,
  bedrooms: 1,
  bathrooms: 1,
  furnished: true,
  hasElectricMeter: false,
  hasWaterMeter: false,
  hasInternet: false,
  status: "VACANT",
  defaultMonthlyRent: 18000,
  defaultNightlyRate: null,
};

describe("useUpdateUnit", () => {
  it("should refresh the pages that show the unit's label", async () => {
    vi.mocked(updateUnit).mockResolvedValue(makeUnit());
    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    queryClient.setQueryData(propertyKeys.lists(), []);
    queryClient.setQueryData(tenantKeys.lists(), []);
    queryClient.setQueryData(chargeKeys.due(), []);
    queryClient.setQueryData(maintenanceKeys.requests(), []);
    const { result } = renderHook(() => useUpdateUnit(), { wrapper });

    const onSuccess = vi.fn();
    act(() =>
      result.current.updateUnit(
        { id: "unit-1", payload: PAYLOAD },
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
