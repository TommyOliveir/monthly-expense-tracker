import type { GovIdType, ITenant } from "../types/tenant";

export const GOV_ID_TYPE_LABELS: Record<GovIdType, string> = {
  PHILSYS: "PhilSys (National ID)",
  DRIVERS_LICENSE: "Driver's license",
  PASSPORT: "Passport",
  UMID: "UMID",
  SSS: "SSS",
  PRC: "PRC",
  POSTAL: "Postal ID",
  VOTERS: "Voter's ID",
  OTHER: "Other ID",
};

export const GOV_ID_TYPES = Object.keys(GOV_ID_TYPE_LABELS) as GovIdType[];

/** "Passport ···567A", or null when no ID is on file. */
export function describeGovId({
  govIdType,
  govIdLast4,
}: Pick<ITenant, "govIdType" | "govIdLast4">) {
  if (!govIdType) return null;
  const label = GOV_ID_TYPE_LABELS[govIdType];
  return govIdLast4 ? `${label} ···${govIdLast4}` : label;
}

/** Digits only, so "0917 123 4567" matches a search for "0917123". */
function digitsOf(text: string) {
  return text.replace(/\D/g, "");
}

export function filterTenants<T extends ITenant>(tenants: T[], query: string) {
  const text = query.trim().toLowerCase();
  if (!text) return tenants;
  const digits = digitsOf(text);
  return tenants.filter(
    (tenant) =>
      tenant.fullName.toLowerCase().includes(text) ||
      tenant.email?.toLowerCase().includes(text) ||
      (digits.length > 0 && digitsOf(tenant.phone).includes(digits)),
  );
}
