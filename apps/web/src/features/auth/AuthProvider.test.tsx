import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  type QueryClient,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "./AuthProvider";
import { makeUser } from "./test-fixtures/userFixtures";
import { clearTokens, getTokens, setTokens } from "@/shared/api/tokenStore";
import { QueryProvider } from "@/shared/providers/QueryProvider";
import { QUERY_CACHE_STORAGE_KEY } from "@/shared/providers/queryCacheStorage";

const SUMMARY_KEY = ["budget", "summary", { month: 11, year: 2026 }];
const TOKENS = { accessToken: "access", refreshToken: "refresh" };

interface ISummaryProps {
  queryFn: () => Promise<string>;
}

const Summary = ({ queryFn }: ISummaryProps) => {
  const { data, isPending } = useQuery({ queryKey: SUMMARY_KEY, queryFn });
  return <p>{isPending ? "loading" : data}</p>;
};

interface ISignedInSummaryProps extends ISummaryProps {
  onQueryClient: (queryClient: QueryClient) => void;
}

// Like TrackerScreen: the data only renders while signed in.
const SignedInSummary = ({ queryFn, onQueryClient }: ISignedInSummaryProps) => {
  const { isAuthenticated } = useAuth();
  onQueryClient(useQueryClient());
  return isAuthenticated ? <Summary queryFn={queryFn} /> : <p>signed out</p>;
};

const AccountMenu = () => {
  const { user, logout } = useAuth();
  return (
    <button onClick={() => void logout()}>{user?.name ?? "nobody"}</button>
  );
};

function readPersistedCache(): string | null {
  return localStorage.getItem(QUERY_CACHE_STORAGE_KEY);
}

describe("AuthProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    clearTokens();
    setTokens(TOKENS);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should wipe cached data, in memory and on disk, when the session ends", async () => {
    let queryClient: QueryClient | undefined;
    render(
      <QueryProvider>
        <AuthProvider>
          <SignedInSummary
            queryFn={() => Promise.resolve("private numbers")}
            onQueryClient={(client) => (queryClient = client)}
          />
        </AuthProvider>
      </QueryProvider>,
    );
    expect(await screen.findByText("private numbers")).toBeInTheDocument();
    await waitFor(() => expect(readPersistedCache()).toContain("private"), {
      timeout: 3000,
    });

    clearTokens();

    expect(await screen.findByText("signed out")).toBeInTheDocument();
    expect(queryClient?.getQueryData(SUMMARY_KEY)).toBeUndefined();
    expect(readPersistedCache() ?? "").not.toContain("private");
  });

  it("should clear tokens and the stored user even when the logout request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    localStorage.setItem("user", JSON.stringify(makeUser()));
    render(
      <QueryProvider>
        <AuthProvider>
          <AccountMenu />
        </AuthProvider>
      </QueryProvider>,
    );

    fireEvent.click(await screen.findByText("Juan Dela Cruz"));

    expect(await screen.findByText("nobody")).toBeInTheDocument();
    expect(getTokens()).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
  });
});
