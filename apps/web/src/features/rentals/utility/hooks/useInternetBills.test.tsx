import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { fetchInternetBills } from "../api/utility";
import { makeInternetRow } from "../test-fixtures/utilityFixtures";
import { useInternetBills } from "./useInternetBills";

vi.mock("../api/utility", () => ({ fetchInternetBills: vi.fn() }));

const DECEMBER = { year: 2026, month: 12 };

describe("useInternetBills", () => {
  it("should refetch on every visit, even while the saved list is fresh", async () => {
    vi.mocked(fetchInternetBills).mockResolvedValue({
      ...DECEMBER,
      suggestedBilledOn: "2026-12-17",
      rows: [makeInternetRow()],
    });
    // Same freshness as the app's QueryProvider: 5 minutes.
    const queryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: 5 * 60 * 1000 } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const firstVisit = renderHook(() => useInternetBills(DECEMBER), {
      wrapper,
    });
    await waitFor(() =>
      expect(firstVisit.result.current.internetMonth).toBeDefined(),
    );
    // Leaving for another page, where a lease or a unit's internet setting changes.
    firstVisit.unmount();

    const secondVisit = renderHook(() => useInternetBills(DECEMBER), {
      wrapper,
    });

    // The saved list shows at once while the new one loads.
    expect(secondVisit.result.current.internetMonth).toBeDefined();
    await waitFor(() => expect(fetchInternetBills).toHaveBeenCalledTimes(2));
  });
});
