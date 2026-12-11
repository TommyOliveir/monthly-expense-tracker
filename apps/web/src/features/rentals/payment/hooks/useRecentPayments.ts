import { useQuery } from "@tanstack/react-query";
import { chargeKeys } from "../queries/chargeKeys";
import * as paymentApi from "../api/payment";

export function useRecentPayments() {
  const {
    data: recentPayments = [],
    isPending: isRecentPaymentsLoading,
    error: recentPaymentsError,
    refetch: refetchRecentPayments,
  } = useQuery({
    queryKey: chargeKeys.recentPayments(),
    queryFn: () => paymentApi.fetchRecentPayments(),
  });

  return {
    recentPayments,
    isRecentPaymentsLoading,
    recentPaymentsError,
    refetchRecentPayments,
  };
}
