import { describe, expect, it } from "vitest";
import {
  makeTenant,
  makeTenantListItem,
} from "../test-fixtures/tenantFixtures";
import { describeGovId, filterTenants } from "./tenantLabels";
import {
  getEmergencyContactFormValues,
  getTenantFormValues,
  validateEmergencyContactForm,
  validateTenantForm,
} from "./validateTenantForm";

describe("describeGovId", () => {
  it("should show the ID type and its last 4 characters", () => {
    expect(describeGovId(makeTenant())).toBe("Passport ···567A");
    expect(describeGovId(makeTenant({ govIdType: null }))).toBeNull();
  });
});

describe("filterTenants", () => {
  const tenants = [
    makeTenantListItem(),
    makeTenantListItem({
      id: "tenant-2",
      fullName: "Jose Rizal",
      phone: "+63 918 555 0000",
      email: null,
    }),
  ];

  it("should match a phone number typed without spaces", () => {
    expect(filterTenants(tenants, "0917123")).toEqual([tenants[0]]);
  });

  it("should match names regardless of case", () => {
    expect(filterTenants(tenants, "  rizal ")).toEqual([tenants[1]]);
  });
});

describe("validateTenantForm", () => {
  it("should save the ID's last 4 in capitals and blanks as null", () => {
    const result = validateTenantForm({
      ...getTenantFormValues(),
      fullName: " Maria Dela Cruz ",
      phone: "0917 123 4567",
      govIdType: "PASSPORT",
      govIdLast4: "567a",
    });

    expect(result).toEqual({
      ok: true,
      payload: {
        fullName: "Maria Dela Cruz",
        phone: "0917 123 4567",
        email: null,
        govIdType: "PASSPORT",
        govIdLast4: "567A",
        notes: null,
      },
    });
  });

  it("should ask which ID the last 4 characters belong to", () => {
    const result = validateTenantForm({
      ...getTenantFormValues(makeTenant()),
      govIdType: "",
    });

    expect(result).toEqual({
      ok: false,
      errors: { govIdType: "Choose which ID these characters are from." },
    });
  });

  it("should reject a bad phone and email", () => {
    const result = validateTenantForm({
      ...getTenantFormValues(makeTenant()),
      phone: "call me",
      email: "maria@",
    });

    expect(result.ok).toBe(false);
    expect(!result.ok && result.errors).toMatchObject({
      phone: "Enter a number like 0917 123 4567.",
      email: "Enter a valid email, or leave it blank.",
    });
  });
});

describe("validateEmergencyContactForm", () => {
  it("should require a name, relationship and phone", () => {
    expect(
      validateEmergencyContactForm(getEmergencyContactFormValues()),
    ).toEqual({
      ok: false,
      errors: {
        name: "Enter their name.",
        relationship: "Say how they're related, like Mother or Friend.",
        phone: "Enter a phone number.",
      },
    });
  });
});
