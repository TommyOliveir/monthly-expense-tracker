import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { IUnitUtilities } from "../types/utility";
import {
  makeInternetEntry,
  makeInternetRow,
  makeMeterReading,
  makeMeterRow,
} from "../test-fixtures/utilityFixtures";
import { UnitUtilitiesCard } from "./UnitUtilitiesCard";

function unitUtilities(overrides: Partial<IUnitUtilities> = {}) {
  const electricity = makeMeterRow();
  return {
    unit: electricity.unit,
    lease: electricity.lease,
    meters: [electricity, makeMeterRow({ utility: "WATER" })],
    internet: makeInternetRow(),
    ...overrides,
  } satisfies IUnitUtilities;
}

function renderCard(unit: IUnitUtilities) {
  const handlers = {
    onEnterReading: vi.fn(),
    onDeleteReading: vi.fn(),
    onEnterBill: vi.fn(),
    onDeleteBill: vi.fn(),
  };
  render(<UnitUtilitiesCard unitUtilities={unit} {...handlers} />);
  return handlers;
}

describe("UnitUtilitiesCard", () => {
  it("should name the tenant once for the whole unit", () => {
    renderCard(unitUtilities());

    const card = screen.getByRole("article", { name: "Unit Room 1" });
    expect(
      within(card).getAllByRole("link", { name: "Maria Santos" }),
    ).toHaveLength(1);
    expect(within(card).queryByText(/Billed to/)).not.toBeInTheDocument();
  });

  it("should link the unit to its property's page", () => {
    renderCard(unitUtilities());

    expect(screen.getByRole("link", { name: "Unit Room 1" })).toHaveAttribute(
      "href",
      "/properties/property-1",
    );
  });

  it("should say when the unit has no lease", () => {
    renderCard(
      unitUtilities({
        lease: null,
        meters: [makeMeterRow({ lease: null })],
        internet: null,
      }),
    );

    expect(screen.getByText(/No lease on this unit/)).toBeInTheDocument();
  });

  it("should name each line's tenant when the lines bill different tenants", () => {
    const juan = {
      id: "lease-2",
      dueDay: 1,
      tenant: { id: "tenant-2", fullName: "Juan Cruz" },
      lastDay: null,
    };
    renderCard(
      unitUtilities({
        lease: undefined,
        meters: [
          makeMeterRow(),
          makeMeterRow({ utility: "WATER", lease: juan }),
        ],
        internet: null,
      }),
    );

    expect(screen.getAllByText(/Billed to/)).toHaveLength(2);
    expect(
      screen.getByRole("link", { name: "Maria Santos" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Juan Cruz" })).toBeInTheDocument();
  });

  it("should show what was entered and the buttons for each line", () => {
    const reading = makeMeterRow({ reading: makeMeterReading() });
    const internet = makeInternetRow({ entry: makeInternetEntry() });
    const water = makeMeterRow({ utility: "WATER" });
    const handlers = renderCard(
      unitUtilities({ meters: [reading, water], internet }),
    );

    expect(
      screen.getByText("1,000 → 1,120 kWh · 120 kWh × ₱14.50"),
    ).toBeInTheDocument();
    expect(screen.getByText("₱1,740.00")).toBeInTheDocument();
    expect(screen.getByText("₱1,299.00")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Edit reading for Electricity, unit Room 1",
      }),
    );
    expect(handlers.onEnterReading).toHaveBeenCalledWith(reading);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Delete reading for Electricity, unit Room 1",
      }),
    );
    expect(handlers.onDeleteReading).toHaveBeenCalledWith(reading);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Enter reading for Water, unit Room 1",
      }),
    );
    expect(handlers.onEnterReading).toHaveBeenCalledWith(water);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Edit bill for internet, unit Room 1",
      }),
    );
    expect(handlers.onEnterBill).toHaveBeenCalledWith(internet);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Delete bill for internet, unit Room 1",
      }),
    );
    expect(handlers.onDeleteBill).toHaveBeenCalledWith(internet);
  });

  it("should show a bill's status and due date", () => {
    renderCard(
      unitUtilities({
        meters: [
          makeMeterRow({
            reading: makeMeterReading(),
            bill: {
              id: "charge-1",
              dueDate: "2027-04-05T00:00:00.000Z",
              amountDue: 1740,
              amountPaid: 0,
              balance: 1740,
              status: "UNPAID",
            },
          }),
        ],
        internet: null,
      }),
    );

    expect(screen.getByText("Unpaid")).toBeInTheDocument();
    expect(screen.getByText("Due Apr 5, 2027")).toBeInTheDocument();
  });
});
