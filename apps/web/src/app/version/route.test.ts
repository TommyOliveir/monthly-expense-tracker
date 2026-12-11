import { describe, expect, it, vi } from "vitest";
import { GET } from "./route";

vi.mock("@/shared/constants/appMetadata", () => ({ APP_VERSION: "abc123" }));

describe("GET /version", () => {
  it("should return this build's version and never be cached", async () => {
    const response = GET();

    await expect(response.json()).resolves.toEqual({ version: "abc123" });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});
