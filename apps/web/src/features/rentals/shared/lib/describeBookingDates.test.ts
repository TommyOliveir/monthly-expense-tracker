import { describe, expect, it } from "vitest";
import type { IBookingSummary } from "@/features/rentals/shared/types/booking";
import { describeBookingDates } from "./describeBookingDates";

const lease: IBookingSummary = {
  kind: "LEASE",
  id: "lease-1",
  tenantId: "tenant-1",
  tenantName: "Maria Dela Cruz",
  from: "2027-01-01T00:00:00.000Z",
  to: "2027-03-11T00:00:00.000Z",
};

describe("describeBookingDates", () => {
  it("should say when the current booking ends", () => {
    expect(describeBookingDates(lease, true)).toBe("until Mar 11, 2027");
    expect(describeBookingDates({ ...lease, kind: "STAY" }, true)).toBe(
      "checks out Mar 11, 2027",
    );
    expect(describeBookingDates({ ...lease, to: null }, true)).toBe(
      "no end date",
    );
  });

  it("should say when the next booking starts", () => {
    expect(describeBookingDates(lease, false)).toBe("from Jan 1, 2027");
  });
});
