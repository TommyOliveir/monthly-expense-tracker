import { act, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchLiveAppVersion } from "../api/appVersion";
import { NewVersionBanner } from "./NewVersionBanner";

const build = vi.hoisted(() => ({ version: "old-sha" as string | undefined }));

vi.mock("@/shared/constants/appMetadata", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  get APP_VERSION() {
    return build.version;
  },
}));
vi.mock("../api/appVersion", () => ({ fetchLiveAppVersion: vi.fn() }));

function bringAppToForeground() {
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

describe("NewVersionBanner", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    build.version = "old-sha";
  });

  it("should offer the update when a newer version is live", async () => {
    vi.mocked(fetchLiveAppVersion).mockResolvedValue("new-sha");

    render(<NewVersionBanner />);

    expect(
      await screen.findByText("A new version of KwartaKo is ready."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Update now" }),
    ).toBeInTheDocument();
  });

  it("should check again when the app comes back to the foreground", async () => {
    vi.mocked(fetchLiveAppVersion).mockResolvedValue("old-sha");
    render(<NewVersionBanner />);
    await waitFor(() => expect(fetchLiveAppVersion).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    vi.mocked(fetchLiveAppVersion).mockResolvedValue("new-sha");
    bringAppToForeground();

    expect(
      await screen.findByRole("button", { name: "Update now" }),
    ).toBeInTheDocument();
    expect(fetchLiveAppVersion).toHaveBeenCalledTimes(2);
  });

  it("should stay hidden when the live version can't be told", async () => {
    vi.mocked(fetchLiveAppVersion).mockResolvedValue(null);

    render(<NewVersionBanner />);

    await waitFor(() => expect(fetchLiveAppVersion).toHaveBeenCalled());
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("should not check at all in a local build without a version", () => {
    build.version = undefined;

    render(<NewVersionBanner />);
    bringAppToForeground();

    expect(fetchLiveAppVersion).not.toHaveBeenCalled();
  });
});
