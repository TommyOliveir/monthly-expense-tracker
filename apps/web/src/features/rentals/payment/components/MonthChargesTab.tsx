"use client";

import { useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { StatCard } from "@/shared/components/StatCard";
import { formatCurrency, formatPercent } from "@/shared/lib/format";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import type { ICharge } from "../types/payment";
import type { ChargeFilter } from "../types/paymentForm";
import { filterCharges, summarizeCharges } from "../utils/summarizeCharges";
import { ChargeLedger } from "./ChargeLedger";

interface IMonthChargesTabProps {
  // Only the tenants' or only the guests' charges due in the month.
  charges: ICharge[];
  // Shown when nothing is due: says when charges appear here.
  emptyText: string;
}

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

/** One tab of the Payments page: the month's totals and charges. */
export const MonthChargesTab = ({
  charges,
  emptyText,
}: IMonthChargesTabProps) => {
  const [filter, setFilter] = useState<ChargeFilter>("ALL");

  if (charges.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  }

  const { expected, collected, outstanding, overdueCount } =
    summarizeCharges(charges);
  const visibleCharges = filterCharges(charges, filter);

  return (
    <div className="flex flex-col gap-6">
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
      <div className="flex flex-col gap-3">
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
    </div>
  );
};
