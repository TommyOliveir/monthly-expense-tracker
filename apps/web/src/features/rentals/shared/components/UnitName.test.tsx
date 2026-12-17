import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UnitName } from "./UnitName";

describe("UnitName", () => {
  it("should show the unit in bold and its property in grey", () => {
    render(<UnitName label="12B" propertyName="Lafayette Park Square" />);

    expect(screen.getByText("Unit 12B")).toHaveClass(
      "text-sm",
      "font-semibold",
    );
    expect(screen.getByText("· Lafayette Park Square")).toHaveClass(
      "text-sm",
      "text-muted-foreground",
    );
  });

  it("should make the unit larger as a row title, keeping the property small", () => {
    render(
      <UnitName
        label="12B"
        propertyName="Lafayette Park Square"
        variant="title"
      />,
    );

    expect(screen.getByText("Unit 12B")).toHaveClass(
      "text-lg",
      "font-semibold",
    );
    expect(screen.getByText("· Lafayette Park Square")).toHaveClass("text-sm");
  });

  it("should link the unit when given a link", () => {
    render(<UnitName label="12B" href="/properties/property-1" />);

    expect(screen.getByRole("link", { name: "Unit 12B" })).toHaveAttribute(
      "href",
      "/properties/property-1",
    );
  });

  it("should show only the unit without a property or link", () => {
    render(<UnitName label="12B" />);

    expect(screen.getByText("Unit 12B")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByText(/·/)).not.toBeInTheDocument();
  });
});
