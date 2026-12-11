import { useQuery } from "@tanstack/react-query";
import type { IYearMonth } from "@/shared/lib/yearMonth";
import { utilityKeys } from "../queries/utilityKeys";
import * as utilityApi from "../api/utility";

export function useInternetBills(month: IYearMonth) {
  const {
    data: internetMonth,
    isPending: isInternetBillsLoading,
    error: internetBillsError,
    refetch: refetchInternetBills,
  } = useQuery({
    queryKey: utilityKeys.internetMonth(month),
    queryFn: () => utilityApi.fetchInternetBills(month),
  });

  return {
    internetMonth,
    isInternetBillsLoading,
    internetBillsError,
    refetchInternetBills,
  };
}
