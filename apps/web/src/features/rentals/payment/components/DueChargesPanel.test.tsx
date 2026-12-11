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

const MARCH = { year: 2027, month: 3 };

describe("DueChargesPanel", () => {
  beforeEach(() => {
    dueState.dueCharges = [
      makeCharge({ id: "late-february", dueDate: "2027-02-05T00:00:00.000Z" }),
      makeCharge({ id: "march-rent", dueDate: "2027-03-05T00:00:00.000Z" }),
    ];
  });

  it("should show every late or due-soon bill on the dashboard", () => {
    render(<DueChargesPanel />);

    expect(
      screen.getByRole("region", { name: "Late or due soon" }),
    ).toBeInTheDocument();
    expect(screen.getByText("late-february")).toBeInTheDocument();
    expect(screen.getByText("march-rent")).toBeInTheDocument();
  });

  it("should not repeat the bills of the month on screen", () => {
    render(<DueChargesPanel exceptMonth={MARCH} />);

    expect(
      screen.getByRole("region", {
        name: "Late or due soon, from other months",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("late-february")).toBeInTheDocument();
    expect(screen.queryByText("march-rent")).not.toBeInTheDocument();
  });

  it("should hide itself when every due bill is in the month on screen", () => {
    dueState.dueCharges = [makeCharge({ id: "march-rent" })];

    const { container } = render(<DueChargesPanel exceptMonth={MARCH} />);

    expect(container).toBeEmptyDOMElement();
  });
});
