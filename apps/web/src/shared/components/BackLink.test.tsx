import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BackLink } from "./BackLink";

describe("BackLink", () => {
  it("should link back with the given label", () => {
    render(<BackLink href="/properties" label="Back to properties" />);

    expect(
      screen.getByRole("link", { name: "Back to properties" }),
    ).toHaveAttribute("href", "/properties");
  });
});
