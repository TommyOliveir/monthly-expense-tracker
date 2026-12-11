import { useAuth } from "@/features/core/auth/AuthProvider";
import { useDueCharges } from "@/features/rentals/payment/hooks/useDueCharges";
import type { NavBadges } from "../types/navigation";

/** The in-app rent reminder: how many charges are overdue or due this week. */
export function useNavBadges(): NavBadges {
  const { isAuthenticated } = useAuth();
  const { dueCharges } = useDueCharges({ enabled: isAuthenticated });

  if (dueCharges.length === 0) return {};
  return {
    "/payments": {
      count: dueCharges.length,
      isUrgent: dueCharges.some((charge) => charge.status === "OVERDUE"),
    },
  };
}
