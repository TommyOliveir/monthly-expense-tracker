import { useQuery } from "@tanstack/react-query";
import { chargeKeys } from "../queries/chargeKeys";
import * as paymentApi from "../api/payment";

interface IUseDueChargesOptions {
  // The nav badge waits for sign-in.
  enabled?: boolean;
}

export function useDueCharges({ enabled = true }: IUseDueChargesOptions = {}) {
  const {
    data: dueCharges = [],
    isPending: isDueChargesLoading,
    error: dueChargesError,
    refetch: refetchDueCharges,
  } = useQuery({
    queryKey: chargeKeys.due(),
    queryFn: () => paymentApi.fetchDueCharges(),
    enabled,
  });

  return {
    dueCharges,
    isDueChargesLoading,
    dueChargesError,
    refetchDueCharges,
  };
}
