import Link from "next/link";
import {
  DropletIcon,
  GaugeIcon,
  PencilIcon,
  Trash2Icon,
  ZapIcon,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { formatCurrency, formatManilaDate } from "@/shared/lib/format";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import { ChargeStatusBadge } from "@/features/rentals/payment/components/ChargeStatusBadge";
import type { IMeterRow } from "../types/utility";
import { describeReading, describeUnbilled } from "../utils/describeMeterRow";
import { UTILITY_LABELS } from "../utils/utilityLabels";
import { describeLeaseEnded } from "../utils/utilityLease";

interface IMeterReadingListProps {
  rows: IMeterRow[];
  onEnterReading: (row: IMeterRow) => void;
  onDeleteReading: (row: IMeterRow) => void;
}

const UTILITY_ICONS = { ELECTRICITY: ZapIcon, WATER: DropletIcon };

function money(amount: number) {
  return formatCurrency(amount, RENT_CURRENCY);
}

export const MeterReadingList = ({
  rows,
  onEnterReading,
  onDeleteReading,
}: IMeterReadingListProps) => {
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {rows.map((row) => {
        const Icon = UTILITY_ICONS[row.utility];
        const name = `${UTILITY_LABELS[row.utility]}, unit ${row.unit.label}`;
        const unbilled = describeUnbilled(row);
        const leaseEnded = row.lease ? describeLeaseEnded(row.lease) : null;
        return (
          <li
            key={`${row.unit.id}-${row.utility}`}
            className="flex flex-wrap items-start gap-x-4 gap-y-2 px-4 py-3"
          >
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand/12 text-brand-foreground">
              <Icon aria-hidden className="size-4" />
            </span>
            {/* Beside the icon (2rem + the 1rem gap), on its own line on phones. */}
            <div className="flex min-w-0 grow basis-[calc(100%-3rem)] flex-col gap-0.5 sm:basis-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">Unit {row.unit.label}</span>
                <span className="text-sm text-muted-foreground">
                  {UTILITY_LABELS[row.utility]}
                </span>
                {row.bill && <ChargeStatusBadge status={row.bill.status} />}
              </div>
              <span className="text-sm text-muted-foreground">
                {row.lease ? (
                  <Link
                    href={`/tenants/${row.lease.tenant.id}`}
                    className="font-medium text-foreground underline-offset-4 hover:underline"
                  >
                    {row.lease.tenant.fullName}
                  </Link>
                ) : (
                  "No lease on this unit"
                )}
                {leaseEnded && ` · ${leaseEnded}`}
                {row.bill && ` · due ${formatManilaDate(row.bill.dueDate)}`}
              </span>
              {row.reading && (
                <span className="text-sm text-muted-foreground tabular-nums">
                  {describeReading(row.utility, row.reading)}
                </span>
              )}
              {unbilled && (
                <span className="text-sm text-muted-foreground">
                  {unbilled}
                </span>
              )}
            </div>
            {row.reading && (
              <span className="pl-12 font-medium tabular-nums sm:pl-0">
                {money(row.reading.amount)}
              </span>
            )}
            <div className="ml-auto flex gap-1">
              {row.reading ? (
                <>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Edit reading for ${name}`}
                    onClick={() => onEnterReading(row)}
                  >
                    <PencilIcon aria-hidden />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Delete reading for ${name}`}
                    onClick={() => onDeleteReading(row)}
                  >
                    <Trash2Icon aria-hidden />
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8"
                  aria-label={`Enter reading for ${name}`}
                  onClick={() => onEnterReading(row)}
                >
                  <GaugeIcon aria-hidden />
                  Enter reading
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
};
