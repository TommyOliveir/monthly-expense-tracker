import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PersonName } from "./PersonName";

describe("PersonName", () => {
  it("should show the name small and bold in the person colour", () => {
    render(<PersonName name="Maria Dela Cruz" />);

    expect(screen.getByText("Maria Dela Cruz")).toHaveClass(
      "text-sm",
      "font-semibold",
      "text-person",
    );
  });

  it("should link to their page when given a link", () => {
    render(<PersonName name="Ken Tanaka" href="/guests/guest-1" />);

    expect(screen.getByRole("link", { name: "Ken Tanaka" })).toHaveAttribute(
      "href",
      "/guests/guest-1",
    );
  });
});
