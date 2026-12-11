export type BookingKind = "LEASE" | "STAY";

// Who is in a unit (or which unit a tenant is in) now or next, as the API
// sends it on units and tenants. Dates are calendar dates at UTC midnight.
export interface IBookingSummary {
  kind: BookingKind;
  id: string;
  tenantId: string;
  tenantName: string;
  from: string;
  // Lease: last day, or null when open-ended. Stay: check-out day.
  to: string | null;
}
