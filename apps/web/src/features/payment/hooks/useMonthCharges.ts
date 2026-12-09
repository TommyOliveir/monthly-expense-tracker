import { useQuery } from "@tanstack/react-query";
import type { IYearMonth } from "@/shared/lib/yearMonth";
import { chargeKeys } from "../queries/chargeKeys";
import * as paymentApi from "../api/payment";

export function useMonthCharges(month: IYearMonth) {
  const {
    data: charges = [],
    isPending: isChargesLoading,
    error: chargesError,
    refetch: refetchCharges,
  } = useQuery({
    queryKey: chargeKeys.month(month),
    queryFn: () => paymentApi.fetchMonthCharges(month),
  });

  return { charges, isChargesLoading, chargesError, refetchCharges };
}
