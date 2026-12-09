import { describe, expect, it } from "vitest";
import { isNavItemActive } from "./isNavItemActive";

describe("isNavItemActive", () => {
  it.each([
    ["/properties", true],
    ["/properties/0b6c", true],
    ["/properties/0b6c/units", true],
    ["/properties-archive", false],
    ["/tracker", false],
    ["/", false],
  ])("should return %s → %s for /properties", (pathname, expected) => {
    expect(isNavItemActive(pathname, "/properties")).toBe(expected);
  });
});
