import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeUnit } from "../test-fixtures/propertyFixtures";
import { UnitList } from "./UnitList";

describe("UnitList", () => {
  it("should mark who is in a unit now and next as a lease or a stay", () => {
    render(
      <UnitList
        units={[
          makeUnit({
            currentBooking: {
              kind: "STAY",
              id: "stay-1",
              tenantId: "tenant-1",
              tenantName: "Juan Santos",
              from: "2027-03-01T00:00:00.000Z",
              to: "2027-03-04T00:00:00.000Z",
            },
            nextBooking: {
              kind: "LEASE",
              id: "lease-1",
              tenantId: "tenant-2",
              tenantName: "Ana Reyes",
              from: "2027-04-01T00:00:00.000Z",
              to: null,
            },
          }),
        ]}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText("Short stay")).toBeInTheDocument();
    expect(screen.getByText("Monthly lease")).toBeInTheDocument();
    expect(screen.getByText(/checks out Mar 4, 2027/)).toBeInTheDocument();
    expect(screen.getByText(/from Apr 1, 2027/)).toBeInTheDocument();
  });

  it("should color an occupied unit apart from a monthly lease", () => {
    render(
      <UnitList
        units={[
          makeUnit({
            status: "OCCUPIED",
            currentBooking: {
              kind: "LEASE",
              id: "lease-1",
              tenantId: "tenant-1",
              tenantName: "Ana Reyes",
              from: "2027-01-01T00:00:00.000Z",
              to: null,
            },
          }),
        ]}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText("Occupied")).toHaveClass("text-success");
    expect(screen.getByText("Monthly lease")).toHaveClass(
      "text-brand-foreground",
    );
  });
});
