import { render, screen, waitFor } from "@testing-library/react";
import { useQuery } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearTokens, setTokens } from "@/shared/api/tokenStore";
import { QueryProvider } from "./QueryProvider";
import { QUERY_CACHE_STORAGE_KEY } from "./queryCacheStorage";

const SUMMARY_KEY = ["budget", "summary", { month: 11, year: 2026 }];
const TOKENS = { accessToken: "access", refreshToken: "refresh" };

interface ISummaryProps {
  queryFn: () => Promise<string>;
}

const Summary = ({ queryFn }: ISummaryProps) => {
  const { data, isPending } = useQuery({ queryKey: SUMMARY_KEY, queryFn });
  return <p>{isPending ? "loading" : data}</p>;
};

function readPersistedCache(): string | null {
  return localStorage.getItem(QUERY_CACHE_STORAGE_KEY);
}

const neverResolves = () => new Promise<string>(() => {});
const DAY_MS = 24 * 60 * 60 * 1000;

describe("QueryProvider persistence", () => {
  beforeEach(() => {
    localStorage.clear();
    clearTokens();
    setTokens(TOKENS);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should show the last saved data on the next app open before the API answers", async () => {
    const firstOpen = render(
      <QueryProvider>
        <Summary queryFn={() => Promise.resolve("₱1,000 budget")} />
      </QueryProvider>,
    );
    // The persister saves on a ~1 s throttle.
    await waitFor(() => expect(readPersistedCache()).toContain("₱1,000"), {
      timeout: 3000,
    });
    firstOpen.unmount();

    // Reopen: the API never answers, yet the saved data is shown.
    render(
      <QueryProvider>
        <Summary queryFn={neverResolves} />
      </QueryProvider>,
    );

    expect(await screen.findByText("₱1,000 budget")).toBeInTheDocument();
  });

  it.each([
    { label: "2 days", days: 2, shown: "₱1,000 budget" },
    { label: "29 days", days: 29, shown: "₱1,000 budget" },
    // Past the 30-day session lifetime the copy is dropped.
    { label: "31 days", days: 31, shown: "loading" },
  ])(
    "should show $shown after $label away while the API wakes up",
    async ({ days, shown }) => {
      const firstOpen = render(
        <QueryProvider>
          <Summary queryFn={() => Promise.resolve("₱1,000 budget")} />
        </QueryProvider>,
      );
      await waitFor(() => expect(readPersistedCache()).toContain("₱1,000"), {
        timeout: 3000,
      });
      firstOpen.unmount();

      const savedAt = Date.now();
      vi.spyOn(Date, "now").mockReturnValue(savedAt + days * DAY_MS);
      render(
        <QueryProvider>
          <Summary queryFn={neverResolves} />
        </QueryProvider>,
      );

      expect(await screen.findByText(shown)).toBeInTheDocument();
    },
  );

  it("should keep data in memory and on disk when you leave the tracker and come back", async () => {
    const fetchSummary = vi.fn(() => Promise.resolve("₱1,000 budget"));
    const view = render(
      <QueryProvider>
        <Summary queryFn={fetchSummary} />
      </QueryProvider>,
    );
    expect(await screen.findByText("₱1,000 budget")).toBeInTheDocument();

    for (let trip = 0; trip < 3; trip++) {
      // Like opening /about: the tracker's query has no observer for a while.
      view.rerender(
        <QueryProvider>
          <p>about</p>
        </QueryProvider>,
      );
      await new Promise((resolve) => setTimeout(resolve, 20));
      view.rerender(
        <QueryProvider>
          <Summary queryFn={fetchSummary} />
        </QueryProvider>,
      );
      expect(screen.getByText("₱1,000 budget")).toBeInTheDocument();
    }

    expect(fetchSummary).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(readPersistedCache()).toContain("₱1,000"), {
      timeout: 3000,
    });
  });

  it.each([
    { label: "after 10 minutes", minutes: 10, calls: 2 },
    // Still fresh (under staleTime): no extra request.
    { label: "after 2 minutes", minutes: 2, calls: 1 },
  ])(
    "should send $calls request(s) in total when the app resumes $label",
    async ({ minutes, calls }) => {
      const fetchSummary = vi.fn(() => Promise.resolve("₱1,000 budget"));
      render(
        <QueryProvider>
          <Summary queryFn={fetchSummary} />
        </QueryProvider>,
      );
      expect(await screen.findByText("₱1,000 budget")).toBeInTheDocument();

      // iOS resumes the same page: no remount, only `visibilitychange`. The
      // browser's event bubbles to `window`, where React Query listens.
      vi.spyOn(Date, "now").mockReturnValue(Date.now() + minutes * 60 * 1000);
      document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 20));

      expect(fetchSummary).toHaveBeenCalledTimes(calls);
    },
  );
});
