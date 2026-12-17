import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { IDashboardSummary } from "../types/dashboard";
import {
  getGettingStartedSteps,
  type IGettingStartedStep,
} from "../utils/gettingStarted";
import { makeDashboardSummary } from "../test-fixtures/dashboardFixtures";
import { DashboardScreen } from "./DashboardScreen";

const summaryState = vi.hoisted(() => ({
  summary: undefined as IDashboardSummary | undefined,
  error: null as Error | null,
  gettingStartedSteps: null as IGettingStartedStep[] | null,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/dashboard",
  useSearchParams: () => new URLSearchParams("month=2027-03"),
}));
vi.mock("../hooks/useDashboardSummary", () => ({
  useDashboardSummary: () => ({
    summary: summaryState.summary,
    isSummaryLoading: false,
    summaryError: summaryState.error,
    refetchSummary: vi.fn(),
  }),
}));
vi.mock("../hooks/useGettingStarted", () => ({
  useGettingStarted: () => ({
    gettingStartedSteps: summaryState.gettingStartedSteps,
  }),
}));
vi.mock("@/features/rentals/payment/components/DueChargesPanel", () => ({
  DueChargesPanel: () => <section aria-label="Late or due soon" />,
}));
vi.mock("@/features/rentals/maintenance/components/OpenRepairsPanel", () => ({
  OpenRepairsPanel: () => <section aria-label="Open repairs" />,
}));

describe("DashboardScreen", () => {
  afterEach(() => {
    summaryState.summary = undefined;
    summaryState.error = null;
    summaryState.gettingStartedSteps = null;
  });

  it("should show the month's numbers", () => {
    summaryState.summary = makeDashboardSummary();
    render(<DashboardScreen />);

    expect(
      screen.getByRole("heading", { name: "March 2027" }),
    ).toBeInTheDocument();
    expect(screen.getByText("₱34,500.00")).toBeInTheDocument();
    expect(
      screen.getByText("+₱18,000.00 vs. February 2027"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Tenants ₱33,000.00 · Guests ₱3,000.00"),
    ).toBeInTheDocument();
    expect(screen.getByText("74%")).toBeInTheDocument();
    expect(screen.getByText("₱2,090.00")).toBeInTheDocument();
    expect(screen.getByText("46 of 62 nights booked")).toBeInTheDocument();
  });

  it("should show a new owner's first steps above the numbers", () => {
    summaryState.summary = makeDashboardSummary();
    summaryState.gettingStartedSteps = getGettingStartedSteps([], 0);
    render(<DashboardScreen />);

    expect(
      screen.getByRole("region", { name: "Get started" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add property" })).toHaveAttribute(
      "href",
      "/properties",
    );
  });

  it("should hide the first steps once they're done", () => {
    summaryState.summary = makeDashboardSummary();
    render(<DashboardScreen />);

    expect(
      screen.queryByRole("region", { name: "Get started" }),
    ).not.toBeInTheDocument();
  });

  it("should offer a retry when the numbers can't load", () => {
    summaryState.error = new Error("Network down");
    render(<DashboardScreen />);

    expect(screen.getByText("Couldn't load March 2027")).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Open repairs" }),
    ).toBeInTheDocument();
  });
});
