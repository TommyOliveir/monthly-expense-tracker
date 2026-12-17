import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ITenantBooking } from "../types/tenant";
import { makeTenantListItem } from "../test-fixtures/tenantFixtures";
import { TenantList } from "./TenantList";

const booking: ITenantBooking = {
  kind: "LEASE",
  id: "lease-1",
  tenantId: "tenant-1",
  tenantName: "Maria Dela Cruz",
  from: "2027-01-01T00:00:00.000Z",
  to: null,
  unit: {
    id: "unit-1",
    label: "12B",
    property: { id: "property-1", name: "Lafayette Park Square" },
  },
};

describe("TenantList", () => {
  it("should mark a tenant's current lease and a guest's next stay", () => {
    render(
      <TenantList
        tenants={[
          makeTenantListItem({ id: "tenant-1", currentBooking: booking }),
          makeTenantListItem({
            id: "guest-1",
            type: "GUEST",
            fullName: "Juan Santos",
            nextBooking: {
              ...booking,
              kind: "STAY",
              id: "stay-1",
              to: "2027-04-04T00:00:00.000Z",
              from: "2027-04-01T00:00:00.000Z",
            },
          }),
          makeTenantListItem({ id: "tenant-3", fullName: "Ana Reyes" }),
          makeTenantListItem({
            id: "guest-2",
            type: "GUEST",
            fullName: "Lito Cruz",
          }),
        ]}
      />,
    );

    expect(screen.getByText("Monthly lease")).toBeInTheDocument();
    // The unit and property are styled apart, so read the whole row.
    expect(
      screen.getByRole("link", { name: /Maria Dela Cruz/ }),
    ).toHaveTextContent("Unit 12B · Lafayette Park Square, no end date");
    expect(screen.getByText("Next:")).toBeInTheDocument();
    expect(screen.getByText("Short stay")).toBeInTheDocument();
    expect(screen.getByText("No current lease")).toBeInTheDocument();
    expect(screen.getByText("No current stay")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Juan Santos/ })).toHaveAttribute(
      "href",
      "/guests/guest-1",
    );
  });
});
