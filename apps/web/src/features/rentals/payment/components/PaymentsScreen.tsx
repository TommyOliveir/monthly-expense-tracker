"use client";

import type { ReactNode } from "react";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Spinner } from "@/shared/components/ui/spinner";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/shared/components/ui/tabs";
import { MonthSwitcher } from "@/shared/components/MonthSwitcher";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { useSelectedMonth } from "@/shared/hooks/useSelectedMonth";
import { useSlowLoadHint } from "@/shared/hooks/useSlowLoadHint";
import { formatMonthLabel } from "@/shared/lib/format";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import {
  compareYearMonth,
  getManilaYearMonth,
  shiftYearMonth,
} from "@/shared/lib/yearMonth";
import { useMonthCharges } from "../hooks/useMonthCharges";
import { splitChargesByBooking } from "../utils/summarizeCharges";
import { DueChargesPanel } from "./DueChargesPanel";
import { MonthChargesTab } from "./MonthChargesTab";
import { OverviewTotals } from "./OverviewTotals";
import { RecentPayments } from "./RecentPayments";

const MonthChargesLoading = () => {
  const hint = useSlowLoadHint();

  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">Loading the month&apos;s charges…</span>
      {hint && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner aria-hidden className="size-3.5 shrink-0" />
          {hint}
        </p>
      )}
      <Skeleton className="h-48 rounded-xl" />
    </div>
  );
};

export const PaymentsScreen = () => {
  // Rent is due by the calendar in Iloilo, not the device's.
  const { selectedMonth, currentMonth, setSelectedMonth } =
    useSelectedMonth(getManilaYearMonth);
  const { charges, isChargesLoading, chargesError, refetchCharges } =
    useMonthCharges(selectedMonth);

  const monthLabel = formatMonthLabel(selectedMonth);
  const isCurrentMonth = compareYearMonth(selectedMonth, currentMonth) === 0;
  const { tenantCharges, guestCharges } = splitChargesByBooking(charges);

  // Loading and errors for the month's charges, the same on every tab.
  const renderMonth = (content: ReactNode) => {
    if (isChargesLoading) return <MonthChargesLoading />;
    if (chargesError && charges.length === 0) {
      return (
        <RetryAlert
          variant="destructive"
          title={`Couldn't load ${monthLabel}`}
          description={getErrorMessage(chargesError)}
          onRetry={() => refetchCharges()}
        />
      );
    }
    return (
      <div className="flex flex-col gap-3">
        {/* A failed refresh must not hide the saved data already on screen. */}
        {chargesError && (
          <RetryAlert
            variant="default"
            title="Couldn't refresh. Showing your saved data."
            description={getErrorMessage(chargesError)}
            onRetry={() => refetchCharges()}
          />
        )}
        {content}
      </div>
    );
  };

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8">
      <header className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">Rentals · Payments</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <h1 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            {monthLabel}
          </h1>
          <MonthSwitcher
            showJumpToCurrent={!isCurrentMonth}
            onPrevious={() =>
              setSelectedMonth(shiftYearMonth(selectedMonth, -1))
            }
            onNext={() => setSelectedMonth(shiftYearMonth(selectedMonth, 1))}
            onJumpToCurrent={() => setSelectedMonth(currentMonth)}
          />
        </div>
      </header>

      <Tabs defaultValue="OVERVIEW" className="gap-6">
        <TabsList className="w-full sm:w-fit">
          <TabsTrigger value="OVERVIEW">Overview</TabsTrigger>
          <TabsTrigger value="TENANTS">Tenant payments</TabsTrigger>
          <TabsTrigger value="GUESTS">Guest payments</TabsTrigger>
        </TabsList>

        <TabsContent value="OVERVIEW" className="flex flex-col gap-8">
          {renderMonth(
            <OverviewTotals
              tenantCharges={tenantCharges}
              guestCharges={guestCharges}
            />,
          )}
          <DueChargesPanel />
          <RecentPayments />
        </TabsContent>

        <TabsContent value="TENANTS">
          {renderMonth(
            <MonthChargesTab
              charges={tenantCharges}
              emptyText={`Nothing is due from tenants in ${monthLabel}. Rent shows up here once a tenant has a lease.`}
            />,
          )}
        </TabsContent>

        <TabsContent value="GUESTS">
          {renderMonth(
            <MonthChargesTab
              charges={guestCharges}
              emptyText={`Nothing is due from guests in ${monthLabel}. A stay is due on its check-in day.`}
            />,
          )}
        </TabsContent>
      </Tabs>
    </main>
  );
};
