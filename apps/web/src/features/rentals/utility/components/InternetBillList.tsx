import Link from "next/link";
import {
  PencilIcon,
  ReceiptTextIcon,
  Trash2Icon,
  WifiIcon,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { formatCurrency, formatManilaDate } from "@/shared/lib/format";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import { ChargeStatusBadge } from "@/features/rentals/payment/components/ChargeStatusBadge";
import type { IInternetRow } from "../types/utility";
import { describeInternetUnbilled } from "../utils/internetBillForm";
import { describeLeaseEnded } from "../utils/utilityLease";

interface IInternetBillListProps {
  rows: IInternetRow[];
  onEnterBill: (row: IInternetRow) => void;
  onDeleteBill: (row: IInternetRow) => void;
}

function money(amount: number) {
  return formatCurrency(amount, RENT_CURRENCY);
}

export const InternetBillList = ({
  rows,
  onEnterBill,
  onDeleteBill,
}: IInternetBillListProps) => {
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {rows.map((row) => {
        const name = `internet, unit ${row.unit.label}`;
        const unbilled = describeInternetUnbilled(row);
        const leaseEnded = row.lease ? describeLeaseEnded(row.lease) : null;
        return (
          <li
            key={row.unit.id}
            className="flex flex-wrap items-start gap-x-4 gap-y-2 px-4 py-3"
          >
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand/12 text-brand-foreground">
              <WifiIcon aria-hidden className="size-4" />
            </span>
            {/* Beside the icon (2rem + the 1rem gap), on its own line on phones. */}
            <div className="flex min-w-0 grow basis-[calc(100%-3rem)] flex-col gap-0.5 sm:basis-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">Unit {row.unit.label}</span>
                <span className="text-sm text-muted-foreground">
                  {row.unit.property.name}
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
              {unbilled && (
                <span className="text-sm text-muted-foreground">
                  {unbilled}
                </span>
              )}
            </div>
            {row.entry && (
              <span className="pl-12 font-medium tabular-nums sm:pl-0">
                {money(row.entry.amount)}
              </span>
            )}
            <div className="ml-auto flex gap-1">
              {row.entry ? (
                <>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Edit bill for ${name}`}
                    onClick={() => onEnterBill(row)}
                  >
                    <PencilIcon aria-hidden />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Delete bill for ${name}`}
                    onClick={() => onDeleteBill(row)}
                  >
                    <Trash2Icon aria-hidden />
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8"
                  aria-label={`Enter bill for ${name}`}
                  onClick={() => onEnterBill(row)}
                >
                  <ReceiptTextIcon aria-hidden />
                  Enter bill
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
};
