"use client";

import { useState } from "react";
import { PlusIcon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { formatCurrency } from "@/shared/lib/format";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import type { ChargeParent } from "../types/payment";
import { useBookingCharges } from "../hooks/useBookingCharges";
import { summarizeCharges } from "../utils/summarizeCharges";
import { ChargeFormDialog } from "./ChargeFormDialog";
import { ChargeLedger } from "./ChargeLedger";
import { ChargeTotals } from "./ChargeTotals";

interface IBookingChargesProps {
  parent: ChargeParent;
}

function describeBalance(outstanding: number, overdueCount: number) {
  if (outstanding === 0) return "All paid";
  const owed = `${formatCurrency(outstanding, RENT_CURRENCY)} to collect`;
  return overdueCount > 0 ? `${owed} · ${overdueCount} late` : owed;
}

/** What one lease or stay has billed and what the tenant paid. */
export const BookingCharges = ({ parent }: IBookingChargesProps) => {
  const { charges, isChargesLoading, chargesError, refetchCharges } =
    useBookingCharges(parent);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const { outstanding, overdueCount } = summarizeCharges(charges);

  const renderContent = () => {
    if (isChargesLoading) return <Skeleton className="h-20 rounded-xl" />;
    if (chargesError && charges.length === 0) {
      return (
        <RetryAlert
          variant="destructive"
          title="Couldn't load the payments"
          description={getErrorMessage(chargesError)}
          onRetry={() => refetchCharges()}
        />
      );
    }
    if (charges.length === 0) {
      return (
        <p className="text-sm text-muted-foreground">
          Nothing is due yet. Charges appear once their month comes.
        </p>
      );
    }
    return (
      <div className="flex flex-col gap-3">
        <ChargeTotals charges={charges} />
        <ChargeLedger charges={charges} showBooking={false} />
      </div>
    );
  };

  return (
    <section aria-label="Payments" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <h4 className="text-sm font-semibold">Payments</h4>
          {charges.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {describeBalance(outstanding, overdueCount)}
            </p>
          )}
        </div>
        <Button
          size="sm"
          variant="outline"
          className="h-8"
          onClick={() => setIsAddOpen(true)}
        >
          <PlusIcon aria-hidden />
          Add charge
        </Button>
      </div>
      {renderContent()}
      <ChargeFormDialog
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        parent={parent}
      />
    </section>
  );
};
