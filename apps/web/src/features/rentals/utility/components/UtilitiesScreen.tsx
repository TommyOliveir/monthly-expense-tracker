"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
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
import type { IMeterRow } from "../types/utility";
import { useDeleteMeterReading } from "../hooks/useDeleteMeterReading";
import { useMeterReadings } from "../hooks/useMeterReadings";
import {
  groupMeterRowsByProperty,
  summarizeMeterRows,
} from "../utils/summarizeMeterRows";
import { UTILITY_LABELS } from "../utils/utilityLabels";
import { MeterReadingFormDialog } from "./MeterReadingFormDialog";
import { MeterReadingList } from "./MeterReadingList";

function money(amount: number) {
  return formatCurrency(amount, RENT_CURRENCY);
}

function describeCollected(collected: number, billed: number) {
  if (billed === 0) return undefined;
  return `${formatPercent(collected / billed)} of billed`;
}

function describeUnread(count: number) {
  if (count === 0) return "Every meter is read";
  return count === 1 ? "1 meter" : `${count} meters`;
}

const MeterRowsLoading = () => {
  const hint = useSlowLoadHint();

  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">Loading the meter readings…</span>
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

const NoMetersYet = () => {
  return (
    <p className="text-sm text-muted-foreground">
      No unit has its own meter yet. Open a property on{" "}
      <Link
        href="/properties"
        className="font-medium text-foreground underline underline-offset-4"
      >
        Properties
      </Link>
      , edit a unit and set Electricity or Water to &ldquo;Own sub-meter&rdquo;.
      Its readings then show up here every month.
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
  const { deleteMeterReading, isDeletingMeterReading } =
    useDeleteMeterReading();
  const [editingRow, setEditingRow] = useState<IMeterRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<IMeterRow | null>(null);

  const rows = meterMonth?.rows ?? [];
  const monthLabel = formatMonthLabel(selectedMonth);
  const isCurrentMonth = compareYearMonth(selectedMonth, currentMonth) === 0;
  const { billed, collected, unreadCount } = summarizeMeterRows(rows);

  const handleConfirmDelete = () => {
    const reading = pendingDelete?.reading;
    if (!reading) return;
    deleteMeterReading(reading.id, {
      onSuccess: () => {
        toast.success("Reading deleted");
        setPendingDelete(null);
      },
      onError: (error) =>
        toast.error("Couldn't delete the reading.", {
          description: getErrorMessage(error),
        }),
    });
  };

  const renderRows = () => {
    if (isMeterReadingsLoading) return <MeterRowsLoading />;
    if (meterReadingsError && !meterMonth) {
      return (
        <RetryAlert
          variant="destructive"
          title={`Couldn't load ${monthLabel}`}
          description={getErrorMessage(meterReadingsError)}
          onRetry={() => refetchMeterReadings()}
        />
      );
    }
    if (rows.length === 0) return <NoMetersYet />;
    return (
      <div className="flex flex-col gap-6">
        {/* A failed refresh must not hide the saved data already on screen. */}
        {meterReadingsError && (
          <RetryAlert
            variant="default"
            title="Couldn't refresh. Showing your saved data."
            description={getErrorMessage(meterReadingsError)}
            onRetry={() => refetchMeterReadings()}
          />
        )}
        {groupMeterRowsByProperty(rows).map((group) => (
          <section
            key={group.property.id}
            aria-label={group.property.name}
            className="flex flex-col gap-3"
          >
            <h2 className="font-display text-xl font-medium">
              {group.property.name}
            </h2>
            <MeterReadingList
              rows={group.rows}
              onEnterReading={setEditingRow}
              onDeleteReading={setPendingDelete}
            />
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
          Read each sub-meter once a month. Usage × your rate is added to the
          tenant&apos;s balance, due with their next rent.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Billed" value={money(billed)} />
        <StatCard
          label="Collected"
          value={money(collected)}
          hint={describeCollected(collected, billed)}
        />
        <StatCard label="Still to read" value={describeUnread(unreadCount)} />
      </div>

      {renderRows()}

      <MeterReadingFormDialog
        open={editingRow !== null}
        onClose={() => setEditingRow(null)}
        row={editingRow}
        month={selectedMonth}
        suggestedReadOn={meterMonth?.suggestedReadOn ?? ""}
      />

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(nextOpen) => !nextOpen && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete the{" "}
              {pendingDelete &&
                UTILITY_LABELS[pendingDelete.utility].toLowerCase()}{" "}
              reading for unit {pendingDelete?.unit.label}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Its bill is removed from the tenant&apos;s balance too. A bill
              with payments can&apos;t be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingMeterReading}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeletingMeterReading}
            >
              {isDeletingMeterReading ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
};
