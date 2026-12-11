import { useQuery } from "@tanstack/react-query";
import { chargeKeys } from "../queries/chargeKeys";
import * as paymentApi from "../api/payment";
import type { ChargeParent, ICharge } from "../types/payment";

function getBookingChargesQuery(parent: ChargeParent) {
  if ("leaseId" in parent) {
    return {
      queryKey: chargeKeys.lease(parent.leaseId),
      queryFn: () => paymentApi.fetchLeaseCharges(parent.leaseId),
    };
  }
  return {
    queryKey: chargeKeys.stay(parent.stayId),
    queryFn: () => paymentApi.fetchStayCharges(parent.stayId),
  };
}

/** Every charge of one lease or stay, with its payments. */
export function useBookingCharges(parent: ChargeParent) {
  const {
    data: charges = [],
    isPending: isChargesLoading,
    error: chargesError,
    refetch: refetchCharges,
  } = useQuery<ICharge[]>(getBookingChargesQuery(parent));

  return { charges, isChargesLoading, chargesError, refetchCharges };
}
