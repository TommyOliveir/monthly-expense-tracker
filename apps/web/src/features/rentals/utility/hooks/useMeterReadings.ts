import { useQuery } from "@tanstack/react-query";
import type { IYearMonth } from "@/shared/lib/yearMonth";
import { utilityKeys } from "../queries/utilityKeys";
import * as utilityApi from "../api/utility";

export function useMeterReadings(month: IYearMonth) {
  const {
    data: meterMonth,
    isPending: isMeterReadingsLoading,
    error: meterReadingsError,
    refetch: refetchMeterReadings,
  } = useQuery({
    queryKey: utilityKeys.meterMonth(month),
    queryFn: () => utilityApi.fetchMeterReadings(month),
  });

  return {
    meterMonth,
    isMeterReadingsLoading,
    meterReadingsError,
    refetchMeterReadings,
  };
}
