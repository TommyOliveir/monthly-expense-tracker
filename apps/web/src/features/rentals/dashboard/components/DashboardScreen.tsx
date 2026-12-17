"use client";

import { Skeleton } from "@/shared/components/ui/skeleton";
import { Spinner } from "@/shared/components/ui/spinner";
import { MonthSwitcher } from "@/shared/components/MonthSwitcher";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { StatCard } from "@/shared/components/StatCard";
import { useSelectedMonth } from "@/shared/hooks/useSelectedMonth";
import { useSlowLoadHint } from "@/shared/hooks/useSlowLoadHint";
import { formatMonthLabel } from "@/shared/lib/format";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import {
  compareYearMonth,
  getManilaYearMonth,
  shiftYearMonth,
} from "@/shared/lib/yearMonth";
import { OpenRepairsPanel } from "@/features/rentals/maintenance/components/OpenRepairsPanel";
import { DueChargesPanel } from "@/features/rentals/payment/components/DueChargesPanel";
import type { IDashboardSummary } from "../types/dashboard";
import { useDashboardSummary } from "../hooks/useDashboardSummary";
import { useGettingStarted } from "../hooks/useGettingStarted";
import {
  describeBookedNights,
  describeIncomeChange,
  describeOccupancy,
  money,
} from "../utils/describeSummary";
import { GettingStartedCard } from "./GettingStartedCard";
import { IncomeChart } from "./IncomeChart";

interface ISummaryStatsProps {
  summary: IDashboardSummary;
}

const SummaryLoading = () => {
  const hint = useSlowLoadHint();

  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">Loading the month&apos;s numbers…</span>
      {hint && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner aria-hidden className="size-3.5 shrink-0" />
          {hint}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
};

const SummaryStats = ({ summary }: ISummaryStatsProps) => {
  const previous = summary.months.at(-2);
  const previousLabel = previous ? formatMonthLabel(previous) : "";

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Rental income"
          value={money(summary.rentalIncome)}
          breakdown={`Tenants ${money(summary.tenantIncome)} · Guests ${money(summary.guestIncome)}`}
          hint={describeIncomeChange(
            summary.rentalIncome,
            previous,
            previousLabel,
          )}
        />
        <StatCard
          label="Repair costs"
          value={money(summary.maintenanceExpenses)}
        />
        <StatCard
          label="Net income"
          value={money(summary.netIncome)}
          hint="Income minus repair costs"
        />
        <StatCard
          label="To collect"
          value={money(summary.outstanding)}
          hint="Unpaid charges due by month end"
        />
        <StatCard
          label="Utilities collected"
          value={money(summary.utilitiesCollected)}
          hint="Electric, water and internet bills paid, not counted as income"
        />
        <StatCard
          label="Occupancy"
          value={describeOccupancy(summary.occupancy)}
          hint={describeBookedNights(summary.occupancy)}
        />
      </div>
      <IncomeChart months={summary.months} />
    </>
  );
};

export const DashboardScreen = () => {
  // Months follow the calendar in Iloilo, like rent.
  const { selectedMonth, currentMonth, setSelectedMonth } =
    useSelectedMonth(getManilaYearMonth);
  const { summary, isSummaryLoading, summaryError, refetchSummary } =
    useDashboardSummary(selectedMonth);
  const { gettingStartedSteps } = useGettingStarted();

  const monthLabel = formatMonthLabel(selectedMonth);
  const isCurrentMonth = compareYearMonth(selectedMonth, currentMonth) === 0;

  const renderSummary = () => {
    if (isSummaryLoading) return <SummaryLoading />;
    if (!summary) {
      return (
        <RetryAlert
          variant="destructive"
          title={`Couldn't load ${monthLabel}`}
          description={getErrorMessage(summaryError)}
          onRetry={() => refetchSummary()}
        />
      );
    }
    return (
      <div className="flex flex-col gap-3">
        {/* A failed refresh must not hide the saved numbers already on screen. */}
        {summaryError && (
          <RetryAlert
            variant="default"
            title="Couldn't refresh. Showing your saved data."
            description={getErrorMessage(summaryError)}
            onRetry={() => refetchSummary()}
          />
        )}
        <SummaryStats summary={summary} />
      </div>
    );
  };

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8">
      <header className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">Rentals · Dashboard</p>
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

      {gettingStartedSteps && (
        <GettingStartedCard steps={gettingStartedSteps} />
      )}

      {renderSummary()}

      <DueChargesPanel />
      <OpenRepairsPanel />
    </main>
  );
};
