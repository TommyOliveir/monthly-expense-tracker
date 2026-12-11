import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeCharge } from "../test-fixtures/paymentFixtures";
import { ChargeTotals } from "./ChargeTotals";

describe("ChargeTotals", () => {
  it("should split rent and utilities and add them up", () => {
    render(
      <ChargeTotals
        charges={[
          makeCharge({ amountDue: 18000, amountPaid: 18000, balance: 0 }),
          makeCharge({
            kind: "ELECTRICITY",
            amountDue: 1740,
            amountPaid: 0,
            balance: 1740,
          }),
        ]}
      />,
    );

    const electricity = screen.getByRole("row", { name: /Electricity/ });
    expect(within(electricity).getAllByText("₱1,740.00")).toHaveLength(2);
    const total = screen.getByRole("row", { name: /Total/ });
    expect(within(total).getByText("₱19,740.00")).toBeInTheDocument();
    expect(within(total).getByText("₱18,000.00")).toBeInTheDocument();
  });

  it("should leave out the total for a single kind of charge", () => {
    render(<ChargeTotals charges={[makeCharge()]} />);

    expect(screen.getByRole("row", { name: /Rent/ })).toBeInTheDocument();
    expect(
      screen.queryByRole("row", { name: /Total/ }),
    ).not.toBeInTheDocument();
  });
});
