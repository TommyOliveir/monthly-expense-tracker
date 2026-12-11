import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IProperty } from "../types/property";
import { makeProperty, makeUnit } from "../test-fixtures/propertyFixtures";
import { UnitSelect } from "./UnitSelect";

let properties: IProperty[] = [];

vi.mock("../hooks/useProperties", () => ({
  useProperties: () => ({ properties, isPropertiesLoading: false }),
}));

function renderSelect() {
  render(<UnitSelect id="unit" value="" onChange={vi.fn()} />);
}

describe("UnitSelect", () => {
  beforeEach(() => {
    properties = [];
  });

  it("should list each unit under its property without a note", () => {
    properties = [makeProperty({ units: [makeUnit({ label: "12B" })] })];

    renderSelect();

    expect(
      screen.getByRole("option", { name: "Unit 12B" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox")).not.toHaveAttribute(
      "aria-describedby",
    );
    expect(screen.queryByText(/No units yet/)).not.toBeInTheDocument();
  });

  it("should link each property without units to its page", () => {
    properties = [
      makeProperty(),
      makeProperty({ id: "property-2", name: "Jaro House", units: [] }),
    ];

    renderSelect();

    expect(screen.getByRole("link", { name: "Jaro House" })).toHaveAttribute(
      "href",
      "/properties/property-2",
    );
    expect(screen.getByRole("combobox")).toHaveAttribute(
      "aria-describedby",
      "unit-units-note",
    );
    expect(
      screen.queryByRole("link", { name: "Lafayette Park Square" }),
    ).not.toBeInTheDocument();
  });

  it("should point to the properties page when there are no properties", () => {
    renderSelect();

    expect(
      screen.getByRole("link", { name: "Add a property" }),
    ).toHaveAttribute("href", "/properties");
  });
});
