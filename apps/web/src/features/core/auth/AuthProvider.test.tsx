import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  type QueryClient,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearTokens, getTokens, setTokens } from "@/shared/api/tokenStore";
import { QueryProvider } from "@/shared/providers/QueryProvider";
import { QUERY_CACHE_STORAGE_KEY } from "@/shared/providers/queryCacheStorage";
import { AuthProvider, useAuth } from "./AuthProvider";
import { makeUser } from "./test-fixtures/userFixtures";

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

const MARIA = makeUser({
  id: "user-2",
  email: "maria@example.com",
  name: "Maria Santos",
});
const MARIA_TOKENS = {
  accessToken: "maria-access",
  refreshToken: "maria-refresh",
};

const SwitchAccountButton = () => {
  const { user, login } = useAuth();
  return (
    <button
      onClick={() => void login({ email: MARIA.email, password: "secret123" })}
    >
      {user?.name ?? "nobody"}
    </button>
  );
};

// The cached summary belongs to whoever `owner` names when it is fetched.
function renderSignedInAs(owner: { name: string }) {
  let queryClient: QueryClient | undefined;
  const queryFn = vi.fn(() => Promise.resolve(`${owner.name}'s numbers`));
  render(
    <QueryProvider>
      <AuthProvider>
        <SignedInSummary
          queryFn={queryFn}
          onQueryClient={(client) => (queryClient = client)}
        />
        <SwitchAccountButton />
      </AuthProvider>
    </QueryProvider>,
  );
  return { queryFn, getQueryClient: () => queryClient };
}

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

  it("should drop the previous account's data when another account signs in", async () => {
    localStorage.setItem("user", JSON.stringify(makeUser()));
    const owner = { name: "Juan" };
    const { getQueryClient } = renderSignedInAs(owner);
    expect(await screen.findByText("Juan's numbers")).toBeInTheDocument();
    await waitFor(() => expect(readPersistedCache()).toContain("Juan's"), {
      timeout: 3000,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          Response.json({ ...MARIA_TOKENS, user: MARIA }, { status: 201 }),
        ),
      ),
    );

    // Juan never logged out: Maria signs in on the same device.
    owner.name = "Maria";
    fireEvent.click(screen.getByText("Juan Dela Cruz"));

    expect(await screen.findByText("Maria's numbers")).toBeInTheDocument();
    expect(screen.getByText("Maria Santos")).toBeInTheDocument();
    expect(getQueryClient()?.getQueryData(SUMMARY_KEY)).toBe("Maria's numbers");
    expect(readPersistedCache() ?? "").not.toContain("Juan's");
  });

  it("should drop the previous account's data when another tab signs in as someone else", async () => {
    localStorage.setItem("user", JSON.stringify(makeUser()));
    const owner = { name: "Juan" };
    renderSignedInAs(owner);
    expect(await screen.findByText("Juan's numbers")).toBeInTheDocument();

    // What the other tab's login writes, in the same order.
    owner.name = "Maria";
    localStorage.setItem("user", JSON.stringify(MARIA));
    const session = JSON.stringify(MARIA_TOKENS);
    localStorage.setItem("session", session);
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: "session", newValue: session }),
      );
    });

    expect(await screen.findByText("Maria's numbers")).toBeInTheDocument();
    expect(screen.getByText("Maria Santos")).toBeInTheDocument();
  });

  it("should keep the cached data when the same account's tokens are refreshed", async () => {
    localStorage.setItem("user", JSON.stringify(makeUser()));
    const { queryFn } = renderSignedInAs({ name: "Juan" });
    expect(await screen.findByText("Juan's numbers")).toBeInTheDocument();

    act(() => setTokens({ accessToken: "new-access", refreshToken: "new" }));

    expect(screen.getByText("Juan's numbers")).toBeInTheDocument();
    expect(queryFn).toHaveBeenCalledTimes(1);
  });
});
