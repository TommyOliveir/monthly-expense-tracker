import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeUnit } from "../test-fixtures/propertyFixtures";
import { PropertyUnitsSection } from "./PropertyUnitsSection";

interface IMockUnitFormDialogProps {
  open: boolean;
}

vi.mock("../hooks/useDeleteUnit", () => ({
  useDeleteUnit: () => ({ deleteUnit: vi.fn(), isDeletingUnit: false }),
}));
vi.mock("./UnitFormDialog", () => ({
  UnitFormDialog: ({ open }: IMockUnitFormDialogProps) =>
    open ? <div role="dialog" aria-label="Add a unit" /> : null,
}));

describe("PropertyUnitsSection", () => {
  it("should show one add-unit button in the empty state when there are no units", () => {
    render(<PropertyUnitsSection propertyId="property-1" units={[]} />);

    expect(screen.getByText("Add your first unit")).toBeInTheDocument();
    const addButtons = screen.getAllByRole("button", { name: "Add unit" });
    expect(addButtons).toHaveLength(1);

    fireEvent.click(addButtons[0]);

    expect(
      screen.getByRole("dialog", { name: "Add a unit" }),
    ).toBeInTheDocument();
  });

  it("should keep the add-unit button in the header once units exist", () => {
    render(
      <PropertyUnitsSection propertyId="property-1" units={[makeUnit()]} />,
    );

    expect(screen.queryByText("Add your first unit")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Add unit" })).toHaveLength(1);
  });
});
