import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { maintenanceKeys } from "@/features/rentals/maintenance/queries/maintenanceKeys";
import { deleteCharge } from "../api/payment";
import { chargeKeys } from "../queries/chargeKeys";
import { useDeleteCharge } from "./useDeleteCharge";

vi.mock("../api/payment", () => ({ deleteCharge: vi.fn() }));

describe("useDeleteCharge", () => {
  it("should refresh repairs, so a repair whose bill was deleted can be billed again", async () => {
    vi.mocked(deleteCharge).mockResolvedValue({ id: "charge-1" });
    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    queryClient.setQueryData(chargeKeys.due(), []);
    queryClient.setQueryData(maintenanceKeys.requests(), []);
    const { result } = renderHook(() => useDeleteCharge(), { wrapper });

    const onSuccess = vi.fn();
    act(() => result.current.deleteCharge("charge-1", { onSuccess }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());

    expect(queryClient.getQueryState(chargeKeys.due())?.isInvalidated).toBe(
      true,
    );
    expect(
      queryClient.getQueryState(maintenanceKeys.requests())?.isInvalidated,
    ).toBe(true);
  });
});
