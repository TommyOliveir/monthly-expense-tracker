import type { TenantType } from "@/features/rentals/shared/types/booking";

export const tenantKeys = {
  all: ["tenants"] as const,
  lists: () => [...tenantKeys.all, "list"] as const,
  // "ALL" when not filtered by type.
  list: (type?: TenantType) => [...tenantKeys.lists(), type ?? "ALL"] as const,
  details: () => [...tenantKeys.all, "detail"] as const,
  detail: (id: string) => [...tenantKeys.details(), id] as const,
};
