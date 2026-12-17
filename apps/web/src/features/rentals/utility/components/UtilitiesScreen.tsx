"use client";

import { useState } from "react";
import Link from "next/link";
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
import type { IInternetRow, IMeterRow } from "../types/utility";
import { useInternetBills } from "../hooks/useInternetBills";
import { useMeterReadings } from "../hooks/useMeterReadings";
import { groupUtilityRowsByUnit } from "../utils/groupUtilityRows";
import { summarizeUtilityRows } from "../utils/summarizeMeterRows";
import { DeleteInternetBillDialog } from "./DeleteInternetBillDialog";
import { DeleteMeterReadingDialog } from "./DeleteMeterReadingDialog";
import { InternetBillFormDialog } from "./InternetBillFormDialog";
import { MeterReadingFormDialog } from "./MeterReadingFormDialog";
import { UnitUtilitiesCard } from "./UnitUtilitiesCard";

function money(amount: number) {
  return formatCurrency(amount, RENT_CURRENCY);
}

function describeCollected(collected: number, billed: number) {
  if (billed === 0) return undefined;
  return `${formatPercent(collected / billed)} of billed`;
}

function describeToEnter(count: number) {
  if (count === 0) return "All entered";
  return count === 1 ? "1 bill" : `${count} bills`;
}

const UtilityRowsLoading = () => {
  const hint = useSlowLoadHint();

  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">Loading the utilities…</span>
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

const NothingToBill = () => {
  return (
    <p className="text-sm text-muted-foreground">
      Nothing to bill this month. A unit shows here when a tenant rents it and
      it has its own meter or internet. To set that up, open a property on{" "}
      <Link
        href="/properties"
        className="font-medium text-foreground underline underline-offset-4"
      >
        Properties
      </Link>
      , edit a unit and set Electricity or Water to &ldquo;Own sub-meter&rdquo;,
      or Internet to &ldquo;Billed monthly&rdquo;.
    </p>
  );
};

export const UtilitiesScreen = () => {
  // Meters are read by the calendar in Iloilo, not the device's.
  const { selectedMonth, currentMonth, setSelectedMonth } =
    useSelectedMonth(getManilaYearMonth);
  const {
    meterMonth,
    isMeterReadingsLoading,
    meterReadingsError,
    refetchMeterReadings,
  } = useMeterReadings(selectedMonth);
  const {
    internetMonth,
    isInternetBillsLoading,
    internetBillsError,
    refetchInternetBills,
  } = useInternetBills(selectedMonth);
  const [editingRow, setEditingRow] = useState<IMeterRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<IMeterRow | null>(null);
  const [editingInternetRow, setEditingInternetRow] =
    useState<IInternetRow | null>(null);
  const [pendingInternetDelete, setPendingInternetDelete] =
    useState<IInternetRow | null>(null);

  const rows = meterMonth?.rows ?? [];
  const internetRows = internetMonth?.rows ?? [];
  const monthLabel = formatMonthLabel(selectedMonth);
  const isCurrentMonth = compareYearMonth(selectedMonth, currentMonth) === 0;
  const { billed, collected, toEnterCount } = summarizeUtilityRows(
    rows,
    internetRows,
  );
  const properties = groupUtilityRowsByUnit(rows, internetRows);
  // A list that never loaded, versus one whose refresh failed over saved data.
  const meterLoadError = meterMonth ? null : meterReadingsError;
  const internetLoadError = internetMonth ? null : internetBillsError;
  const refreshError =
    (meterMonth ? meterReadingsError : null) ??
    (internetMonth ? internetBillsError : null);

  const handleRetryRefresh = () => {
    if (meterReadingsError) void refetchMeterReadings();
    if (internetBillsError) void refetchInternetBills();
  };

  const renderRows = () => {
    // Both lists first, so the cards don't reshuffle when one arrives.
    if (isMeterReadingsLoading || isInternetBillsLoading) {
      return <UtilityRowsLoading />;
    }
    const hasLoadError = Boolean(meterLoadError ?? internetLoadError);
    if (!hasLoadError && properties.length === 0) return <NothingToBill />;
    return (
      <div className="flex flex-col gap-6">
        {meterLoadError && (
          <RetryAlert
            variant="destructive"
            title="Couldn't load the meter readings"
            description={getErrorMessage(meterLoadError)}
            onRetry={() => refetchMeterReadings()}
          />
        )}
        {internetLoadError && (
          <RetryAlert
            variant="destructive"
            title="Couldn't load the internet bills"
            description={getErrorMessage(internetLoadError)}
            onRetry={() => refetchInternetBills()}
          />
        )}
        {/* A failed refresh must not hide the saved data already on screen. */}
        {refreshError && (
          <RetryAlert
            variant="default"
            title="Couldn't refresh. Showing your saved data."
            description={getErrorMessage(refreshError)}
            onRetry={handleRetryRefresh}
          />
        )}
        {properties.map((group) => (
          <section
            key={group.property.id}
            aria-label={group.property.name}
            className="flex flex-col gap-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 className="font-display text-xl font-medium">
                {group.property.name}
              </h2>
              <p className="text-sm text-muted-foreground">
                {group.enteredCount} of {group.totalCount} entered
              </p>
            </div>
            <ul className="flex flex-col gap-3">
              {group.units.map((unitUtilities) => (
                <li key={unitUtilities.unit.id}>
                  <UnitUtilitiesCard
                    unitUtilities={unitUtilities}
                    onEnterReading={setEditingRow}
                    onDeleteReading={setPendingDelete}
                    onEnterBill={setEditingInternetRow}
                    onDeleteBill={setPendingInternetDelete}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    );
  };

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8">
      <header className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">Rentals · Utilities</p>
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
        <p className="max-w-2xl text-sm text-muted-foreground">
          Once a month, read each sub-meter and enter each internet bill.
          It&apos;s added to the tenant&apos;s balance, due with their next
          rent.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Billed" value={money(billed)} />
        <StatCard
          label="Collected"
          value={money(collected)}
          hint={describeCollected(collected, billed)}
        />
        <StatCard
          label="Still to enter"
          value={describeToEnter(toEnterCount)}
        />
      </div>

      {renderRows()}

      <MeterReadingFormDialog
        open={editingRow !== null}
        onClose={() => setEditingRow(null)}
        row={editingRow}
        month={selectedMonth}
        suggestedReadOn={meterMonth?.suggestedReadOn ?? ""}
      />

      <InternetBillFormDialog
        open={editingInternetRow !== null}
        onClose={() => setEditingInternetRow(null)}
        row={editingInternetRow}
        month={selectedMonth}
        suggestedBilledOn={internetMonth?.suggestedBilledOn ?? ""}
      />

      <DeleteMeterReadingDialog
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        row={pendingDelete}
      />

      <DeleteInternetBillDialog
        open={pendingInternetDelete !== null}
        onClose={() => setPendingInternetDelete(null)}
        row={pendingInternetDelete}
      />
    </main>
  );
};
