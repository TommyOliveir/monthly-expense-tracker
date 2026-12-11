import type { LucideIcon } from "lucide-react";
import { BOOKING_KINDS } from "@/features/rentals/shared/constants/bookingKinds";
import type { TenantType } from "@/features/rentals/shared/types/booking";
import type { GovIdType, ITenant } from "../types/tenant";

interface ITenantTypeText {
  // "Tenants", the page title.
  plural: string;
  // "tenant", inside sentences.
  singular: string;
  listPath: string;
  emptyDescription: string;
  formDescription: string;
  // The icon of the booking they have: a lease or a stay.
  Icon: LucideIcon;
}

// Tenants and guests share one list in the API but have their own pages.
export const TENANT_TYPE_TEXT: Record<TenantType, ITenantTypeText> = {
  TENANT: {
    plural: "Tenants",
    singular: "tenant",
    listPath: "/tenants",
    emptyDescription:
      "People who rent a unit by the month. You add their lease from their page.",
    formDescription:
      "Someone who rents by the month. You add their lease next.",
    Icon: BOOKING_KINDS.LEASE.Icon,
  },
  GUEST: {
    plural: "Guests",
    singular: "guest",
    listPath: "/guests",
    emptyDescription:
      "People who book a short stay. You book their stay from their page.",
    formDescription: "Someone booking a short stay. You book their stay next.",
    Icon: BOOKING_KINDS.STAY.Icon,
  },
};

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
