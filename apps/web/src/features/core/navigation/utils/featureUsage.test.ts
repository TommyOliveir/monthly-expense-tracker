import { describe, expect, it } from "vitest";
import {
  makeProperty,
  makeUnit,
} from "@/features/rentals/property/test-fixtures/propertyFixtures";
import { NAV_GROUPS } from "../navItems";
import { getFeaturesInUse, splitNavGroups } from "./featureUsage";

const stay = {
  kind: "STAY" as const,
  id: "stay-1",
  tenantId: "guest-1",
  tenantName: "Ana Reyes",
  from: "2027-03-01T00:00:00.000Z",
  to: "2027-03-04T00:00:00.000Z",
};

function usageFor(unitOverrides: Parameters<typeof makeUnit>[0] = {}) {
  return getFeaturesInUse({
    properties: [makeProperty({ units: [makeUnit(unitOverrides)] })],
    guestCount: 0,
    repairCount: 0,
  });
}

describe("getFeaturesInUse", () => {
  it("should use none of the optional pages for a new owner", () => {
    expect(
      getFeaturesInUse({ properties: [], guestCount: 0, repairCount: 0 }),
    ).toEqual({ guests: false, utilities: false, maintenance: false });
    expect(usageFor()).toEqual({
      guests: false,
      utilities: false,
      maintenance: false,
    });
  });

  it.each([
    [{ hasElectricMeter: true }],
    [{ hasWaterMeter: true }],
    [{ hasInternet: true }],
  ])("should use Utilities once a unit has %o", (overrides) => {
    expect(usageFor(overrides).utilities).toBe(true);
  });

  it("should use Guests once a unit has a nightly rate or a short stay", () => {
    expect(usageFor({ defaultNightlyRate: 1500 }).guests).toBe(true);
    expect(usageFor({ currentBooking: stay }).guests).toBe(true);
    expect(usageFor({ nextBooking: stay }).guests).toBe(true);
    expect(
      getFeaturesInUse({ properties: [], guestCount: 1, repairCount: 0 })
        .guests,
    ).toBe(true);
  });

  it("should use Maintenance once a repair exists", () => {
    expect(usageFor({ openRepairs: 1 }).maintenance).toBe(true);
    expect(
      getFeaturesInUse({ properties: [], guestCount: 0, repairCount: 2 })
        .maintenance,
    ).toBe(true);
  });
});

describe("splitNavGroups", () => {
  it("should move the optional pages not used yet under More", () => {
    const [rentals, personal] = splitNavGroups(NAV_GROUPS, {
      guests: false,
      utilities: true,
      maintenance: false,
    });

    expect(rentals.items.map((item) => item.label)).toEqual([
      "Dashboard",
      "Properties",
      "Tenants",
      "Payments",
      "Utilities",
    ]);
    expect(rentals.moreItems?.map((item) => item.label)).toEqual([
      "Guests",
      "Maintenance",
    ]);
    expect(personal.moreItems).toBeUndefined();
  });

  it("should leave out More once every optional page is used", () => {
    const [rentals] = splitNavGroups(NAV_GROUPS, {
      guests: true,
      utilities: true,
      maintenance: true,
    });

    expect(rentals.items).toHaveLength(7);
    expect(rentals.moreItems).toBeUndefined();
  });
});
