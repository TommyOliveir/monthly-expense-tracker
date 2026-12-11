import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeProperty } from "../test-fixtures/propertyFixtures";
import { PropertyCard } from "./PropertyCard";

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
});
