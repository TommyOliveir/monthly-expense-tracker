import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
  beforeEach(() => {
    // A month before the fixture's Mar 5, 2027 due date.
    vi.useFakeTimers({
      now: new Date("2027-02-05T02:00:00Z"),
      toFake: ["Date"],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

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

  it("should count down the days on an unpaid charge due this week", () => {
    vi.setSystemTime(new Date("2027-03-02T02:00:00Z"));

    renderList([makeCharge()]);

    expect(screen.getByText("Due in 3 days · Mar 5, 2027")).toBeInTheDocument();
  });

  it("should mark whether a charge is for a monthly lease or a short stay", () => {
    renderList([
      makeCharge({ id: "rent" }),
      makeCharge({
        id: "stay",
        kind: "STAY",
        booking: { ...makeCharge().booking, kind: "STAY", id: "stay-1" },
      }),
    ]);

    expect(screen.getByText("Monthly lease")).toBeInTheDocument();
    expect(screen.getByText("Short stay")).toBeInTheDocument();
  });

  it("should leave the kind out on a tenant's own lease or stay", () => {
    renderList([makeCharge()], false);

    expect(screen.queryByText("Monthly lease")).not.toBeInTheDocument();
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
