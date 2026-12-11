import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ICharge } from "../types/payment";
import { makeCharge } from "../test-fixtures/paymentFixtures";
import { BookingCharges } from "./BookingCharges";

const bookingState = vi.hoisted(() => ({ charges: [] as ICharge[] }));

vi.mock("../hooks/useBookingCharges", () => ({
  useBookingCharges: () => ({
    charges: bookingState.charges,
    isChargesLoading: false,
    chargesError: null,
    refetchCharges: vi.fn(),
  }),
}));
vi.mock("./ChargeLedger", () => ({ ChargeLedger: () => <ul /> }));
vi.mock("./ChargeTotals", () => ({ ChargeTotals: () => <table /> }));
vi.mock("./ChargeFormDialog", () => ({ ChargeFormDialog: () => null }));

const PARENT = { stayId: "stay-1" };

describe("BookingCharges", () => {
  afterEach(() => {
    bookingState.charges = [];
  });

  it("should show a late balance in red", () => {
    bookingState.charges = [makeCharge({ status: "OVERDUE" })];
    render(<BookingCharges parent={PARENT} />);

    expect(screen.getByText("₱18,000.00 to collect · 1 late")).toHaveClass(
      "text-destructive",
    );
  });

  it("should show a balance not yet late in amber", () => {
    bookingState.charges = [makeCharge()];
    render(<BookingCharges parent={PARENT} />);

    expect(screen.getByText("₱18,000.00 to collect")).toHaveClass(
      "text-warning",
    );
  });

  it("should show a paid booking in green", () => {
    bookingState.charges = [
      makeCharge({ amountPaid: 18000, balance: 0, status: "PAID" }),
    ];
    render(<BookingCharges parent={PARENT} />);

    expect(screen.getByText("All paid")).toHaveClass("text-success");
  });
});
