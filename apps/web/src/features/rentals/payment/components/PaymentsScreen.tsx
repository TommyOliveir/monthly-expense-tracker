"use client";

import { useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Spinner } from "@/shared/components/ui/spinner";
import { MonthSwitcher } from "@/shared/components/MonthSwitcher";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { StatCard } from "@/shared/components/StatCard";
import { useSelectedMonth } from "@/shared/hooks/useSelectedMonth";
import { useSlowLoadHint } from "@/shared/hooks/useSlowLoadHint";
import {
  formatCurrency,
  formatMonthLabel,
  formatPercent,
} from "@/shared/lib/format";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import {
  compareYearMonth,
  getManilaYearMonth,
  shiftYearMonth,
} from "@/shared/lib/yearMonth";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import type { ChargeFilter } from "../types/paymentForm";
import { useMonthCharges } from "../hooks/useMonthCharges";
import { filterCharges, summarizeCharges } from "../utils/summarizeCharges";
import { ChargeLedger } from "./ChargeLedger";
import { DueChargesPanel } from "./DueChargesPanel";

const FILTERS: { value: ChargeFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "UNPAID", label: "Not paid" },
  { value: "OVERDUE", label: "Late" },
  { value: "PAID", label: "Paid" },
];

const EMPTY_FILTER_TEXT: Record<ChargeFilter, string> = {
  ALL: "",
  UNPAID: "Everything due this month is paid.",
  OVERDUE: "Nothing due this month is late.",
  PAID: "Nothing due this month is paid yet.",
};

function money(amount: number) {
  return formatCurrency(amount, RENT_CURRENCY);
}

function describeCollected(collected: number, expected: number) {
  if (expected === 0) return undefined;
  return `${formatPercent(collected / expected)} of expected`;
}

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
  const [filter, setFilter] = useState<ChargeFilter>("ALL");

  const monthLabel = formatMonthLabel(selectedMonth);
  const isCurrentMonth = compareYearMonth(selectedMonth, currentMonth) === 0;
  const { expected, collected, outstanding, overdueCount } =
    summarizeCharges(charges);
  const visibleCharges = filterCharges(charges, filter);

  const renderCharges = () => {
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
    if (charges.length === 0) {
      return (
        <p className="text-sm text-muted-foreground">
          Nothing is due in {monthLabel}. Rent shows up here once a tenant has a
          lease.
        </p>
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
        <div
          role="group"
          aria-label="Show charges"
          className="flex flex-wrap gap-1"
        >
          {FILTERS.map((option) => (
            <Button
              key={option.value}
              size="sm"
              variant={filter === option.value ? "secondary" : "ghost"}
              className="h-8"
              aria-pressed={filter === option.value}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
        {visibleCharges.length > 0 ? (
          <ChargeLedger charges={visibleCharges} showBooking />
        ) : (
          <p className="text-sm text-muted-foreground">
            {EMPTY_FILTER_TEXT[filter]}
          </p>
        )}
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

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Expected" value={money(expected)} />
        <StatCard
          label="Collected"
          value={money(collected)}
          hint={describeCollected(collected, expected)}
        />
        <StatCard
          label="To collect"
          value={money(outstanding)}
          hint={overdueCount > 0 ? `${overdueCount} late` : undefined}
        />
      </div>

      <DueChargesPanel exceptMonth={selectedMonth} />

      <section
        aria-label={`Due in ${monthLabel}`}
        className="flex flex-col gap-3"
      >
        <h2 className="font-display text-xl font-medium">
          Due in {monthLabel}
        </h2>
        {renderCharges()}
      </section>
    </main>
  );
};
