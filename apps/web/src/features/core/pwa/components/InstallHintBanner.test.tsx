import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { InstallHintBanner } from "./InstallHintBanner";
import type { InstallMethod, InstallOutcome } from "../types/installPrompt";

const dismissInstallHint = vi.fn();
const promptInstall = vi.fn<() => Promise<InstallOutcome>>();
let installMethod: InstallMethod | null = "ios-manual";
let isInstallHintVisible = true;
let activeSegment: string | null = null;

vi.mock("../hooks/useInstallHint", () => ({
  useInstallHint: () => ({
    installMethod,
    isInstallHintVisible,
    dismissInstallHint,
    promptInstall,
  }),
}));
vi.mock("next/navigation", () => ({
  useSelectedLayoutSegment: () => activeSegment,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe("InstallHintBanner", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    installMethod = "ios-manual";
    isInstallHintVisible = true;
    activeSegment = null;
  });

  it("should leave the app pages to the banner beside the sidebar", () => {
    activeSegment = "(app)";
    const { rerender } = render(<InstallHintBanner hiddenInSegment="(app)" />);

    expect(
      screen.queryByRole("button", { name: "Show me how" }),
    ).not.toBeInTheDocument();

    activeSegment = "login";
    rerender(<InstallHintBanner hiddenInSegment="(app)" />);

    expect(
      screen.getByRole("button", { name: "Show me how" }),
    ).toBeInTheDocument();
  });

  it("should take the width it is given, to line up with the page", () => {
    render(<InstallHintBanner className="max-w-4xl" />);

    const wrapper = screen
      .getByRole("button", { name: "Show me how" })
      .closest("div.mx-auto");
    expect(wrapper).toHaveClass("max-w-4xl");
    expect(wrapper).not.toHaveClass("max-w-6xl");
  });

  it("should open the step-by-step guide on iPhone", async () => {
    render(<InstallHintBanner />);

    fireEvent.click(screen.getByRole("button", { name: "Show me how" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Add to Home Screen");
    expect(promptInstall).not.toHaveBeenCalled();
  });

  it("should lead with the ⋯ menu on Safari 26 (e.g. an iPhone 11 Pro on iOS 26)", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
    );
    render(<InstallHintBanner />);

    fireEvent.click(screen.getByRole("button", { name: "Show me how" }));

    const [shareStep] = within(await screen.findByRole("dialog")).getAllByRole(
      "listitem",
    );
    expect(shareStep).toHaveTextContent(
      "Tap the ⋯ button on the right of the address bar",
    );
  });

  it("should open the browser's install prompt where supported", async () => {
    installMethod = "native-prompt";
    promptInstall.mockResolvedValue("accepted");
    render(<InstallHintBanner />);

    fireEvent.click(screen.getByRole("button", { name: "Install" }));

    await waitFor(() => expect(promptInstall).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Installing KwartaKo…"),
    );
  });

  it("should stay quiet when the user cancels the browser prompt", async () => {
    installMethod = "native-prompt";
    promptInstall.mockResolvedValue("dismissed");
    render(<InstallHintBanner />);

    fireEvent.click(screen.getByRole("button", { name: "Install" }));

    await waitFor(() => expect(promptInstall).toHaveBeenCalled());
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Install" })).toBeEnabled(),
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("should show an error if the prompt fails", async () => {
    installMethod = "native-prompt";
    promptInstall.mockRejectedValue(new Error("boom"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<InstallHintBanner />);

    fireEvent.click(screen.getByRole("button", { name: "Install" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
  });

  it("should close via the dismiss button", () => {
    render(<InstallHintBanner />);

    fireEvent.click(
      screen.getByRole("button", { name: "Dismiss install hint" }),
    );

    expect(dismissInstallHint).toHaveBeenCalledTimes(1);
  });

  it("should render nothing when the hint is hidden", () => {
    isInstallHintVisible = false;
    render(<InstallHintBanner />);

    expect(
      screen.queryByRole("region", { name: "Install KwartaKo" }),
    ).not.toBeInTheDocument();
  });
});
