import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { fetchMeterReadings } from "../api/utility";
import { makeMeterRow } from "../test-fixtures/utilityFixtures";
import { useMeterReadings } from "./useMeterReadings";

vi.mock("../api/utility", () => ({ fetchMeterReadings: vi.fn() }));

const DECEMBER = { year: 2026, month: 12 };

describe("useMeterReadings", () => {
  it("should refetch on every visit, even while the saved list is fresh", async () => {
    vi.mocked(fetchMeterReadings).mockResolvedValue({
      ...DECEMBER,
      suggestedReadOn: "2026-12-17",
      rows: [makeMeterRow()],
    });
    // Same freshness as the app's QueryProvider: 5 minutes.
    const queryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: 5 * 60 * 1000 } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const firstVisit = renderHook(() => useMeterReadings(DECEMBER), {
      wrapper,
    });
    await waitFor(() =>
      expect(firstVisit.result.current.meterMonth).toBeDefined(),
    );
    // Leaving for another page, where a lease or a unit's meter changes.
    firstVisit.unmount();

    const secondVisit = renderHook(() => useMeterReadings(DECEMBER), {
      wrapper,
    });

    // The saved list shows at once while the new one loads.
    expect(secondVisit.result.current.meterMonth).toBeDefined();
    await waitFor(() => expect(fetchMeterReadings).toHaveBeenCalledTimes(2));
  });
});
