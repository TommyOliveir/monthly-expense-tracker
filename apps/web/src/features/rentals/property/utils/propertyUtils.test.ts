import { describe, expect, it } from "vitest";
import { makeUnit } from "../test-fixtures/propertyFixtures";
import { formatPropertyAddress } from "./propertyLabels";
import { summarizeUnits } from "./summarizeUnits";
import { getUnitFormValues, validateUnitForm } from "./validateUnitForm";
import {
  getPropertyFormValues,
  validatePropertyForm,
} from "./validatePropertyForm";

describe("summarizeUnits", () => {
  it("should count occupied and vacant units", () => {
    expect(
      summarizeUnits([
        makeUnit({ status: "OCCUPIED" }),
        makeUnit({ status: "VACANT" }),
        makeUnit({ status: "MAINTENANCE" }),
      ]),
    ).toEqual({ total: 3, occupied: 1, vacant: 1 });
  });
});

describe("formatPropertyAddress", () => {
  it("should skip a missing barangay", () => {
    expect(
      formatPropertyAddress({
        addressLine: "Diversion Rd",
        barangay: null,
        city: "Iloilo City",
      }),
    ).toBe("Diversion Rd, Iloilo City");
  });
});

describe("validatePropertyForm", () => {
  it("should trim values and send empty optional fields as null", () => {
    const result = validatePropertyForm({
      ...getPropertyFormValues(),
      name: "  Lafayette Park Square ",
      addressLine: "Megaworld Blvd",
    });

    expect(result).toEqual({
      ok: true,
      payload: {
        name: "Lafayette Park Square",
        type: "CONDO",
        addressLine: "Megaworld Blvd",
        barangay: null,
        city: "Iloilo City",
        province: "Iloilo",
        notes: null,
      },
    });
  });

  it("should require a name and an address", () => {
    const result = validatePropertyForm(getPropertyFormValues());

    expect(result.ok).toBe(false);
    expect(!result.ok && Object.keys(result.errors)).toEqual([
      "name",
      "addressLine",
    ]);
  });
});

describe("validateUnitForm", () => {
  it("should send which sub-meters the unit has", () => {
    const result = validateUnitForm({
      ...getUnitFormValues(),
      label: "Room 3",
      hasElectricMeter: true,
    });

    expect(result.ok && result.payload).toMatchObject({
      hasElectricMeter: true,
      hasWaterMeter: false,
    });
  });

  it("should turn empty number fields into null", () => {
    const result = validateUnitForm({ ...getUnitFormValues(), label: "7A" });

    expect(result).toEqual({
      ok: true,
      payload: expect.objectContaining({
        label: "7A",
        floor: null,
        defaultMonthlyRent: null,
      }),
    });
  });

  it("should parse rent with thousands separators", () => {
    const result = validateUnitForm({
      ...getUnitFormValues(),
      label: "7A",
      defaultMonthlyRent: "18,500",
    });

    expect(result.ok && result.payload.defaultMonthlyRent).toBe(18500);
  });

  it("should reject a fractional bedroom count", () => {
    const result = validateUnitForm({
      ...getUnitFormValues(),
      label: "7A",
      bedrooms: "1.5",
    });

    expect(!result.ok && result.errors.bedrooms).toBe("Enter a whole number.");
  });
});
