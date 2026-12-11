import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PropertyTypeBadge } from "./PropertyTypeBadge";

describe("PropertyTypeBadge", () => {
  it.each([
    ["CONDO", "Condo", "condo", "lucide-building"],
    ["APARTMENT", "Apartment", "apartment", "lucide-building-complex"],
    ["HOUSE", "House", "house", "lucide-house"],
    ["ROOM", "Room", "room", "lucide-door-open"],
  ] as const)(
    "should show %s with its own color and icon",
    (type, label, tone, iconClass) => {
      render(<PropertyTypeBadge type={type} />);

      const badge = screen.getByText(label);
      expect(badge).toHaveClass(`bg-${tone}/12`, `text-${tone}`);
      // The type's tint replaces the badge's default background.
      expect(badge).not.toHaveClass("bg-secondary");
      expect(badge.querySelector("svg")).toHaveClass(iconClass);
    },
  );

  it("should leave the icon out when told to", () => {
    render(<PropertyTypeBadge type="HOUSE" showIcon={false} />);

    expect(screen.getByText("House").querySelector("svg")).toBeNull();
  });
});
