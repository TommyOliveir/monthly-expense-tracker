import { useRecentPayments } from "@/features/rentals/payment/hooks/useRecentPayments";
import { useProperties } from "@/features/rentals/property/hooks/useProperties";
import { getGettingStartedSteps } from "../utils/gettingStarted";

/**
 * The new owner's checklist, null when it isn't needed: every step done,
 * or the data still loading or failed (it's only a helper; the pages it links
 * to show their own errors).
 */
export function useGettingStarted() {
  const { properties, isPropertiesLoading, propertiesError } = useProperties();
  const { recentPayments, isRecentPaymentsLoading, recentPaymentsError } =
    useRecentPayments();

  const isHidden =
    isPropertiesLoading ||
    isRecentPaymentsLoading ||
    Boolean(propertiesError ?? recentPaymentsError);
  const steps = isHidden
    ? null
    : getGettingStartedSteps(properties, recentPayments.length);
  const isFinished = steps?.every((step) => step.isDone) ?? false;

  return { gettingStartedSteps: isFinished ? null : steps };
}
