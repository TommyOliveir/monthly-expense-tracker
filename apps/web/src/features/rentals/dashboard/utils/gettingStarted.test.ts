import { describe, expect, it } from "vitest";
import {
  makeProperty,
  makeUnit,
} from "@/features/rentals/property/test-fixtures/propertyFixtures";
import { getGettingStartedSteps } from "./gettingStarted";

const lease = {
  kind: "LEASE" as const,
  id: "lease-1",
  tenantId: "tenant-1",
  tenantName: "Maria Santos",
  from: "2027-01-01T00:00:00.000Z",
  to: null,
};

function doneFlags(...args: Parameters<typeof getGettingStartedSteps>) {
  return getGettingStartedSteps(...args).map((step) => step.isDone);
}

describe("getGettingStartedSteps", () => {
  it("should start a new owner at adding a property", () => {
    const steps = getGettingStartedSteps([], 0);

    expect(steps.map((step) => step.label)).toEqual([
      "Add your property",
      "Add a unit or room",
      "Add a tenant and their lease",
      "Record a payment",
    ]);
    expect(steps.every((step) => !step.isDone)).toBe(true);
    expect(steps[1].href).toBe("/properties");
  });

  it("should send the owner to their property to add a unit", () => {
    const steps = getGettingStartedSteps([makeProperty({ units: [] })], 0);

    expect(steps.map((step) => step.isDone)).toEqual([
      true,
      false,
      false,
      false,
    ]);
    expect(steps[1].href).toBe("/properties/property-1");
  });

  it("should tick the tenant step once a unit has a booking", () => {
    expect(
      doneFlags(
        [makeProperty({ units: [makeUnit({ nextBooking: lease })] })],
        0,
      ),
    ).toEqual([true, true, true, false]);
  });

  it("should count earlier steps as done once a payment is recorded", () => {
    // The only lease has ended, so no unit has a booking any more.
    expect(doneFlags([makeProperty()], 3)).toEqual([true, true, true, true]);
  });
});
