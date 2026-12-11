import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { IStayWithUnit } from "../types/booking";
import { StayList } from "./StayList";

const STAY: IStayWithUnit = {
  id: "stay-1",
  unitId: "unit-1",
  tenantId: "guest-1",
  checkIn: "2027-03-12T00:00:00.000Z",
  checkOut: "2027-03-14T00:00:00.000Z",
  nightlyRate: 1200,
  cleaningFee: 100,
  guests: 2,
  source: "DIRECT",
  notes: null,
  unit: {
    id: "unit-1",
    label: "12B",
    property: { id: "property-1", name: "Lafayette Park Square" },
  },
};

describe("StayList", () => {
  it("should show each stay's payments without a button to open them", () => {
    render(
      <StayList
        stays={[STAY]}
        today="2027-03-01"
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        renderPayments={(stay) => <p>Payments of {stay.id}</p>}
      />,
    );

    expect(screen.getByText("Payments of stay-1")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Payments/ }),
    ).not.toBeInTheDocument();
  });
});
