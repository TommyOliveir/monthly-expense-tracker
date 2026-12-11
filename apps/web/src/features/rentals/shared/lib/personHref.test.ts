import { describe, expect, it } from "vitest";
import { getBookerHref, getPersonHref } from "./personHref";

describe("personHref", () => {
  it("should send tenants and guests to their own pages", () => {
    expect(getPersonHref("TENANT", "t-1")).toBe("/tenants/t-1");
    expect(getPersonHref("GUEST", "g-1")).toBe("/guests/g-1");
  });

  it("should send a lease to its tenant and a stay to its guest", () => {
    expect(getBookerHref("LEASE", "t-1")).toBe("/tenants/t-1");
    expect(getBookerHref("STAY", "g-1")).toBe("/guests/g-1");
  });
});
