import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { IRecentPayment } from "../types/payment";
import {
  makeRecentPayment,
  makeStayCharge,
} from "../test-fixtures/paymentFixtures";
import { RecentPayments } from "./RecentPayments";

const recentState = vi.hoisted(() => ({
  recentPayments: [] as IRecentPayment[],
}));

vi.mock("../hooks/useRecentPayments", () => ({
  useRecentPayments: () => ({
    recentPayments: recentState.recentPayments,
    isRecentPaymentsLoading: false,
    recentPaymentsError: null,
    refetchRecentPayments: vi.fn(),
  }),
}));

describe("RecentPayments", () => {
  afterEach(() => {
    recentState.recentPayments = [];
  });

  it("should show who paid, how much, when and how", () => {
    recentState.recentPayments = [
      makeRecentPayment(),
      makeRecentPayment(
        { id: "payment-2", amount: 2500, method: "CASH", reference: null },
        makeStayCharge(),
      ),
    ];
    render(<RecentPayments />);

    expect(
      screen.getByRole("link", { name: "Maria Dela Cruz" }),
    ).toHaveAttribute("href", "/tenants/tenant-1");
    expect(screen.getByRole("link", { name: "Jose Rizal" })).toHaveAttribute(
      "href",
      "/guests/guest-1",
    );
    expect(screen.getByText("₱5,000.00")).toBeInTheDocument();
    expect(
      screen.getByText("Mar 6, 2027 · GCash · ref 1234 567 890"),
    ).toBeInTheDocument();
    expect(screen.getByText("Mar 6, 2027 · Cash")).toBeInTheDocument();
  });

  it("should say when no payment is recorded yet", () => {
    render(<RecentPayments />);

    expect(
      screen.getByText(
        "No payments yet. They show up here once you record one.",
      ),
    ).toBeInTheDocument();
  });
});
