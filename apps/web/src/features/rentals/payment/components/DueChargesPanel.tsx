"use client";

import { BellRingIcon } from "lucide-react";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { useDueCharges } from "../hooks/useDueCharges";
import { ChargeLedger } from "./ChargeLedger";

/** The in-app reminder: what is late, and what is due within a week. */
export const DueChargesPanel = () => {
  const {
    dueCharges,
    isDueChargesLoading,
    dueChargesError,
    refetchDueCharges,
  } = useDueCharges();

  const title = "Late or due soon";

  const renderContent = () => {
    if (isDueChargesLoading) return <Skeleton className="h-24 rounded-xl" />;
    if (dueChargesError && dueCharges.length === 0) {
      return (
        <RetryAlert
          variant="destructive"
          title="Couldn't load what is due"
          description={getErrorMessage(dueChargesError)}
          onRetry={() => refetchDueCharges()}
        />
      );
    }
    if (dueCharges.length === 0) {
      return (
        <p className="text-sm text-muted-foreground">
          Nothing is late, and nothing is due in the next 7 days.
        </p>
      );
    }
    return <ChargeLedger charges={dueCharges} showBooking />;
  };

  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 font-display text-xl font-medium">
        <BellRingIcon aria-hidden className="size-5 text-warning" />
        {title}
      </h2>
      {renderContent()}
    </section>
  );
};
