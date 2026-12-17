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
    // Which units are listed depends on leases and unit settings changed on
    // other pages, so it refreshes on every visit (still showing the saved
    // list first), like the dashboard.
    staleTime: 0,
  });

  return {
    internetMonth,
    isInternetBillsLoading,
    internetBillsError,
    refetchInternetBills,
  };
}
