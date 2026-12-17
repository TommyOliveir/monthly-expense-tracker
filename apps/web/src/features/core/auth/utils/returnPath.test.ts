import { describe, expect, it } from "vitest";
import { getLoginHref, getReturnPath } from "./returnPath";

describe("getLoginHref", () => {
  it("should carry the page to return to", () => {
    expect(getLoginHref("/tracker")).toBe("/login?mode=login&next=%2Ftracker");
  });

  it("should keep the register mode", () => {
    expect(getLoginHref("/tracker", "register")).toBe(
      "/login?mode=register&next=%2Ftracker",
    );
  });
});

describe("getReturnPath", () => {
  it.each([
    ["/tracker", "/tracker"],
    ["/properties/abc-123", "/properties/abc-123"],
    ["/payments?tab=guests#due", "/payments?tab=guests#due"],
  ])("should return to the app page %s", (next, expected) => {
    expect(getReturnPath(next)).toBe(expected);
  });

  it.each([
    ["missing", null],
    ["empty", ""],
    ["a full URL", "https://evil.example/tracker"],
    ["a protocol-relative URL", "//evil.example"],
    ["a backslash URL", "/\\evil.example"],
    ["a tab-hidden URL", "/\t/evil.example"],
    ["a relative path", "tracker"],
    ["the login page", "/login?mode=register"],
  ])("should open the start page when next is %s", (_label, next) => {
    expect(getReturnPath(next)).toBe("/dashboard");
  });
});
