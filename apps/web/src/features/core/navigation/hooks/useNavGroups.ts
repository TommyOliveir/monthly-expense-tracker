import { useAuth } from "@/features/core/auth/AuthProvider";
import { useMaintenanceRequests } from "@/features/rentals/maintenance/hooks/useMaintenanceRequests";
import { useProperties } from "@/features/rentals/property/hooks/useProperties";
import { useTenants } from "@/features/rentals/tenant/hooks/useTenants";
import { NAV_GROUPS } from "../navItems";
import { getFeaturesInUse, splitNavGroups } from "../utils/featureUsage";

/**
 * The menu as the owner sees it: Guests, Utilities and Maintenance wait under
 * "More" until their data shows they are used, so a new owner starts with
 * the few pages they need. Until the lists load (or if one fails), the pages
 * stay under "More", still one click away.
 */
export function useNavGroups() {
  const { isAuthenticated } = useAuth();
  const { properties } = useProperties({ enabled: isAuthenticated });
  const { tenants: guests } = useTenants("GUEST", {
    enabled: isAuthenticated,
  });
  const { requests } = useMaintenanceRequests({ enabled: isAuthenticated });

  return splitNavGroups(
    NAV_GROUPS,
    getFeaturesInUse({
      properties,
      guestCount: guests.length,
      repairCount: requests.length,
    }),
  );
}
