import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ICharge } from "../types/payment";
import { makeCharge } from "../test-fixtures/paymentFixtures";
import { DueChargesPanel } from "./DueChargesPanel";

const dueState = vi.hoisted(() => ({ dueCharges: [] as ICharge[] }));

vi.mock("../hooks/useDueCharges", () => ({
  useDueCharges: () => ({
    dueCharges: dueState.dueCharges,
    isDueChargesLoading: false,
    dueChargesError: null,
    refetchDueCharges: vi.fn(),
  }),
}));

vi.mock("./ChargeLedger", () => ({
  ChargeLedger: ({ charges }: { charges: ICharge[] }) => (
    <ul>
      {charges.map((charge) => (
        <li key={charge.id}>{charge.id}</li>
      ))}
    </ul>
  ),
}));

describe("DueChargesPanel", () => {
  beforeEach(() => {
    dueState.dueCharges = [
      makeCharge({ id: "late-february", dueDate: "2027-02-05T00:00:00.000Z" }),
      makeCharge({ id: "march-rent", dueDate: "2027-03-05T00:00:00.000Z" }),
    ];
  });

  it("should show every late or due-soon bill", () => {
    render(<DueChargesPanel />);

    expect(
      screen.getByRole("region", { name: "Late or due soon" }),
    ).toBeInTheDocument();
    expect(screen.getByText("late-february")).toBeInTheDocument();
    expect(screen.getByText("march-rent")).toBeInTheDocument();
  });
});
