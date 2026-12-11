"use client";

import { useState } from "react";
import {
  CircleAlertIcon,
  CircleCheckIcon,
  ClockIcon,
  PlusIcon,
  WalletIcon,
} from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { formatCurrency } from "@/shared/lib/format";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { cn } from "@/shared/lib/utils";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import type { ChargeParent } from "../types/payment";
import { useBookingCharges } from "../hooks/useBookingCharges";
import { summarizeCharges } from "../utils/summarizeCharges";
import { ChargeFormDialog } from "./ChargeFormDialog";
import { ChargeLedger } from "./ChargeLedger";
import { CHARGE_STATUS_CLASSES } from "./ChargeStatusBadge";
import { ChargeTotals } from "./ChargeTotals";

interface IBookingChargesProps {
  parent: ChargeParent;
}

interface IBalancePillProps {
  outstanding: number;
  overdueCount: number;
}

function describeBalance(outstanding: number, overdueCount: number) {
  if (outstanding === 0) return "All paid";
  const owed = `${formatCurrency(outstanding, RENT_CURRENCY)} to collect`;
  return overdueCount > 0 ? `${owed} · ${overdueCount} late` : owed;
}

// Red when something is late, amber while money is owed, green when paid,
// in the same colors as each charge's status.
function getBalanceLook(outstanding: number, overdueCount: number) {
  if (overdueCount > 0) {
    return { className: CHARGE_STATUS_CLASSES.OVERDUE, Icon: CircleAlertIcon };
  }
  if (outstanding > 0) {
    return { className: CHARGE_STATUS_CLASSES.PARTIAL, Icon: ClockIcon };
  }
  return { className: CHARGE_STATUS_CLASSES.PAID, Icon: CircleCheckIcon };
}

const BalancePill = ({ outstanding, overdueCount }: IBalancePillProps) => {
  const { className, Icon } = getBalanceLook(outstanding, overdueCount);

  return (
    <Badge
      variant="secondary"
      className={cn(
        "h-auto min-h-7 gap-1.5 px-2.5 py-1 text-sm whitespace-normal",
        className,
      )}
    >
      <Icon aria-hidden />
      {describeBalance(outstanding, overdueCount)}
    </Badge>
  );
};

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
    <section
      aria-label="Payments"
      className="flex flex-col gap-3 rounded-xl border bg-muted/50 p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col items-start gap-1.5">
          <h4 className="flex items-center gap-2 text-base font-semibold">
            <WalletIcon aria-hidden className="size-4 text-brand" />
            Payments
          </h4>
          {charges.length > 0 && (
            <BalancePill
              outstanding={outstanding}
              overdueCount={overdueCount}
            />
          )}
        </div>
        <Button size="sm" className="h-8" onClick={() => setIsAddOpen(true)}>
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
