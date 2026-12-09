import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeDashboardSummary } from "../test-fixtures/dashboardFixtures";
import { IncomeChart } from "./IncomeChart";

describe("IncomeChart", () => {
  it("should give screen readers every month as a table row", () => {
    render(<IncomeChart months={makeDashboardSummary().months} />);

    const table = screen.getByRole("table", {
      name: "Rental income and repair costs per month",
    });
    const march = within(table).getByRole("row", { name: /March 2027/ });

    expect(within(table).getAllByRole("row")).toHaveLength(7);
    expect(march).toHaveTextContent("₱36,000.00");
    expect(march).toHaveTextContent("₱1,500.00");
  });
});
