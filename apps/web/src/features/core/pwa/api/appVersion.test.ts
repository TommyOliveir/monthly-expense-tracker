import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchLiveAppVersion } from "./appVersion";

function mockFetch(response: Response | Error) {
  const fetchMock =
    response instanceof Error
      ? vi.fn().mockRejectedValue(response)
      : vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("fetchLiveAppVersion", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should return the live version without using the HTTP cache", async () => {
    const fetchMock = mockFetch(Response.json({ version: "abc123" }));

    await expect(fetchLiveAppVersion()).resolves.toBe("abc123");
    expect(fetchMock).toHaveBeenCalledWith("/version", { cache: "no-store" });
  });

  it("should return null when the live build has no version", async () => {
    mockFetch(Response.json({ version: null }));

    await expect(fetchLiveAppVersion()).resolves.toBeNull();
  });

  it.each([
    ["a network error", new TypeError("Failed to fetch")],
    ["a server error", new Response("oops", { status: 500 })],
    ["an unexpected body", Response.json({ hello: "world" })],
  ])("should return null and log on %s", async (_case, response) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mockFetch(response);

    await expect(fetchLiveAppVersion()).resolves.toBeNull();
    expect(warn).toHaveBeenCalledWith(
      "[version] Couldn't check for a new version",
      expect.any(Error),
    );
  });
});
