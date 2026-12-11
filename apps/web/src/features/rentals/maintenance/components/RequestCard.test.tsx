import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeMaintenanceRequest } from "../test-fixtures/maintenanceFixtures";
import type { IMaintenanceRequest } from "../types/maintenance";
import { RequestCard } from "./RequestCard";

function renderCard(request: IMaintenanceRequest) {
  const actions = {
    onStatusChange: vi.fn(),
    onEdit: vi.fn(),
    onViewPhotos: vi.fn(),
    onBill: vi.fn(),
    onDelete: vi.fn(),
  };
  render(<RequestCard request={request} showStatus={false} {...actions} />);
  return actions;
}

describe("RequestCard", () => {
  it("should link the assignee's phone number", () => {
    renderCard(
      makeMaintenanceRequest({
        status: "ASSIGNED",
        assignee: {
          id: "person-1",
          name: "Jun",
          phone: "0917 555 0101",
          trade: "PLUMBER",
        },
      }),
    );

    expect(screen.getByRole("link", { name: "0917 555 0101" })).toHaveAttribute(
      "href",
      "tel:0917 555 0101",
    );
    expect(screen.getByText(/Plumber/)).toBeInTheDocument();
  });

  it("should move the request on with the main button", () => {
    const request = makeMaintenanceRequest();
    const { onStatusChange } = renderCard(request);

    fireEvent.click(screen.getByRole("button", { name: "Start work" }));

    expect(onStatusChange).toHaveBeenCalledWith(request, "IN_PROGRESS");
  });

  it("should show the cost and whether it was billed", () => {
    renderCard(
      makeMaintenanceRequest({
        cost: 1500,
        costPaidOn: "2027-03-09T00:00:00.000Z",
        chargeId: "charge-1",
      }),
    );

    expect(screen.getByText(/₱1,500.00 · paid Mar 9, 2027/)).toHaveTextContent(
      "billed to the tenant",
    );
  });

  it("should flag urgent requests", () => {
    renderCard(makeMaintenanceRequest({ priority: "URGENT" }));

    expect(screen.getByText("Urgent")).toBeInTheDocument();
  });
});
