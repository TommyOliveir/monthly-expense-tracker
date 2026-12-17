import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeProperty, makeUnit } from "../test-fixtures/propertyFixtures";
import { PropertyCard } from "./PropertyCard";

// Counts sit in their own span ("<span>3</span> units"), so match the whole
// text of the innermost element that holds it, not one text node.
function byFullText(text: string) {
  return (_content: string, element: Element | null) =>
    element?.textContent === text &&
    Array.from(element.children).every((child) => child.textContent !== text);
}

describe("PropertyCard", () => {
  it("should show the type's icon once, in the tile", () => {
    const { container } = render(
      <PropertyCard property={makeProperty({ type: "HOUSE" })} />,
    );

    const icons = container.querySelectorAll("svg.lucide-house");
    expect(icons).toHaveLength(1);
    expect(icons[0].parentElement).toHaveClass("bg-house/12", "text-house");
    expect(screen.getByText("House").querySelector("svg")).toBeNull();
  });

  it("should link to the property", () => {
    render(<PropertyCard property={makeProperty({ id: "property-7" })} />);

    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "/properties/property-7",
    );
  });

  it("should count the units with occupied and vacant badges", () => {
    render(
      <PropertyCard
        property={makeProperty({
          units: [
            makeUnit({ id: "unit-1", status: "OCCUPIED" }),
            makeUnit({ id: "unit-2", status: "OCCUPIED" }),
            makeUnit({ id: "unit-3", status: "VACANT" }),
          ],
        })}
      />,
    );

    expect(screen.getByText(byFullText("3 units"))).toBeInTheDocument();
    expect(screen.getByText(byFullText("2 Occupied"))).toHaveClass(
      "text-success",
    );
    expect(screen.getByText(byFullText("1 Vacant"))).toHaveClass(
      "text-warning",
    );
    expect(
      screen.getByText("Open this property to add more units."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Next step/)).not.toBeInTheDocument();
  });

  it("should leave out a status no unit has", () => {
    render(
      <PropertyCard
        property={makeProperty({ units: [makeUnit({ status: "VACANT" })] })}
      />,
    );

    expect(screen.getByText(byFullText("1 unit"))).toBeInTheDocument();
    expect(screen.getByText(byFullText("1 Vacant"))).toBeInTheDocument();
    expect(screen.queryByText(/Occupied/)).not.toBeInTheDocument();
  });

  it("should tell how to add a unit when the property has none", () => {
    render(<PropertyCard property={makeProperty({ units: [] })} />);

    expect(screen.getByText("Next step: add a unit.")).toBeInTheDocument();
    expect(
      screen.getByText(/Open this property to add each room/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
