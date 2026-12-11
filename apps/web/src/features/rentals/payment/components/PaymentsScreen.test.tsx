import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ICharge } from "../types/payment";
import { makeCharge, makeStayCharge } from "../test-fixtures/paymentFixtures";
import { PaymentsScreen } from "./PaymentsScreen";

const monthState = vi.hoisted(() => ({ charges: [] as ICharge[] }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/payments",
  useSearchParams: () => new URLSearchParams("month=2027-03"),
}));
vi.mock("../hooks/useMonthCharges", () => ({
  useMonthCharges: () => ({
    charges: monthState.charges,
    isChargesLoading: false,
    chargesError: null,
    refetchCharges: vi.fn(),
  }),
}));
vi.mock("./DueChargesPanel", () => ({
  DueChargesPanel: () => <section aria-label="Late or due soon" />,
}));
vi.mock("./RecentPayments", () => ({
  RecentPayments: () => <section aria-label="Recently received" />,
}));
vi.mock("./ChargeLedger", () => ({
  ChargeLedger: ({ charges }: { charges: ICharge[] }) => (
    <ul aria-label="Charges">
      {charges.map((charge) => (
        <li key={charge.id}>{charge.booking.tenant.fullName}</li>
      ))}
    </ul>
  ),
}));

describe("PaymentsScreen", () => {
  afterEach(() => {
    monthState.charges = [];
  });

  it("should split the month's totals into tenants and guests", () => {
    monthState.charges = [
      makeCharge({ amountPaid: 18000, balance: 0, status: "PAID" }),
      makeStayCharge(),
    ];
    render(<PaymentsScreen />);

    expect(screen.getByText("₱20,500.00")).toBeInTheDocument();
    expect(
      screen.getByText("Tenants ₱18,000.00 · Guests ₱2,500.00"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Tenants ₱0.00 · Guests ₱2,500.00"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Late or due soon" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Recently received" }),
    ).toBeInTheDocument();
  });

  it("should list only the guests' charges on the guest tab", () => {
    monthState.charges = [makeCharge(), makeStayCharge()];
    render(<PaymentsScreen />);

    fireEvent.click(screen.getByRole("tab", { name: "Guest payments" }));

    const list = screen.getByRole("list", { name: "Charges" });
    expect(list).toHaveTextContent("Jose Rizal");
    expect(list).not.toHaveTextContent("Maria Dela Cruz");
  });

  it("should say when no tenant owes anything this month", () => {
    monthState.charges = [makeStayCharge()];
    render(<PaymentsScreen />);

    fireEvent.click(screen.getByRole("tab", { name: "Tenant payments" }));

    expect(
      screen.getByText(
        "Nothing is due from tenants in March 2027. Rent shows up here once a tenant has a lease.",
      ),
    ).toBeInTheDocument();
  });
});
