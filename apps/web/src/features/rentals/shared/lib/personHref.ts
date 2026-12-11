import type {
  BookingKind,
  TenantType,
} from "@/features/rentals/shared/types/booking";

/** A tenant's or a guest's page. */
export function getPersonHref(type: TenantType, id: string) {
  return `${type === "GUEST" ? "/guests" : "/tenants"}/${id}`;
}

/** The page of whoever holds a booking: a lease's tenant or a stay's guest. */
export function getBookerHref(kind: BookingKind, tenantId: string) {
  return getPersonHref(kind === "STAY" ? "GUEST" : "TENANT", tenantId);
}
