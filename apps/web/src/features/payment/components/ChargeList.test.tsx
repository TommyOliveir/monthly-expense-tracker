import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeCharge, makePayment } from "../test-fixtures/paymentFixtures";
import type { ICharge } from "../types/payment";
import { ChargeList } from "./ChargeList";

function renderList(charges: ICharge[], showBooking = true) {
  const callbacks = {
    onRecordPayment: vi.fn(),
    onEditCharge: vi.fn(),
    onDeleteCharge: vi.fn(),
    onViewReceipts: vi.fn(),
    onDeletePayment: vi.fn(),
  };
  render(
    <ChargeList charges={charges} showBooking={showBooking} {...callbacks} />,
  );
  return callbacks;
}

describe("ChargeList", () => {
  it("should show what is left on a partly paid charge", () => {
    renderList([
      makeCharge({
        status: "PARTIAL",
        amountPaid: 5000,
        balance: 13000,
        payments: [makePayment()],
      }),
    ]);

    expect(
      screen.getByText("Due Mar 5, 2027 · ₱5,000.00 paid, ₱13,000.00 left"),
    ).toBeInTheDocument();
    expect(screen.getByText(/GCash · ref 1234 567 890/)).toBeInTheDocument();
  });

  it("should not offer a payment on a charge that is paid", () => {
    renderList([makeCharge({ status: "PAID", amountPaid: 18000, balance: 0 })]);

    expect(
      screen.queryByRole("button", { name: "Record payment" }),
    ).not.toBeInTheDocument();
  });

  it("should only let bills added by hand be edited", () => {
    const callbacks = renderList([
      makeCharge({ id: "rent" }),
      makeCharge({ id: "water", kind: "OTHER", description: "Water, March" }),
    ]);

    expect(
      screen.queryByRole("button", { name: "Edit Rent · March 2027" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Edit Water, March" }));
    expect(callbacks.onEditCharge).toHaveBeenCalledWith(
      expect.objectContaining({ id: "water" }),
    );
  });

  it("should leave out the tenant on a tenant's own page", () => {
    renderList([makeCharge()], false);

    expect(
      screen.queryByRole("link", { name: "Maria Dela Cruz" }),
    ).not.toBeInTheDocument();
  });
});
