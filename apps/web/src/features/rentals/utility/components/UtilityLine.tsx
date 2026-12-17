import { PencilIcon, Trash2Icon, type LucideIcon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { formatCurrency, formatManilaDate } from "@/shared/lib/format";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import { PersonName } from "@/features/rentals/shared/components/PersonName";
import { getPersonHref } from "@/features/rentals/shared/lib/personHref";
import { ChargeStatusBadge } from "@/features/rentals/payment/components/ChargeStatusBadge";
import type { IUtilityBill, IUtilityLease } from "../types/utility";
import { describeLeaseEnded } from "../utils/utilityLease";

interface IUtilityLineProps {
  Icon: LucideIcon;
  // "Electricity", "Water" or "Internet".
  label: string;
  // For the buttons' names: "reading" or "bill".
  entryName: string;
  // For the buttons' names: "Electricity, unit Room 1".
  itemName: string;
  enterLabel: string;
  EnterIcon: LucideIcon;
  isEntered: boolean;
  amount: number | null;
  // "1,000 → 1,120 kWh · 120 kWh × ₱14.50" for a meter reading.
  detail: string | null;
  // Why an entered line has no bill.
  note: string | null;
  bill: IUtilityBill | null;
  // Who this line bills, shown only when the card header can't name one
  // tenant for every line.
  showLease: boolean;
  lease: IUtilityLease | null;
  onEnter: () => void;
  onDelete: () => void;
}

function money(amount: number) {
  return formatCurrency(amount, RENT_CURRENCY);
}

/** One utility of a unit on the Utilities page: what was entered and billed. */
export const UtilityLine = ({
  Icon,
  label,
  entryName,
  itemName,
  enterLabel,
  EnterIcon,
  isEntered,
  amount,
  detail,
  note,
  bill,
  showLease,
  lease,
  onEnter,
  onDelete,
}: IUtilityLineProps) => {
  const leaseEnded = showLease && lease ? describeLeaseEnded(lease) : null;

  return (
    <li className="flex flex-wrap items-start gap-x-3 gap-y-2 py-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand/12 text-brand-foreground">
        <Icon aria-hidden className="size-4" />
      </span>
      {/* Beside the icon (2rem + the 0.75rem gap), on its own line on phones. */}
      <div className="flex min-w-0 grow basis-[calc(100%-2.75rem)] flex-col gap-0.5 sm:basis-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{label}</span>
          {bill && <ChargeStatusBadge status={bill.status} />}
        </div>
        {showLease && (
          <span className="text-sm text-muted-foreground">
            {lease ? (
              <>
                Billed to{" "}
                <PersonName
                  name={lease.tenant.fullName}
                  href={getPersonHref("TENANT", lease.tenant.id)}
                />
              </>
            ) : (
              "No lease on this unit"
            )}
            {leaseEnded && ` · ${leaseEnded}`}
          </span>
        )}
        {detail && (
          <span className="text-sm text-muted-foreground tabular-nums">
            {detail}
          </span>
        )}
        {bill && (
          <span className="text-sm text-muted-foreground">
            Due {formatManilaDate(bill.dueDate)}
          </span>
        )}
        {note && <span className="text-sm text-muted-foreground">{note}</span>}
      </div>
      {amount !== null && (
        <span className="pl-11 font-medium tabular-nums sm:pl-0">
          {money(amount)}
        </span>
      )}
      <div className="ml-auto flex gap-1">
        {isEntered ? (
          <>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={`Edit ${entryName} for ${itemName}`}
              onClick={onEnter}
            >
              <PencilIcon aria-hidden />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={`Delete ${entryName} for ${itemName}`}
              onClick={onDelete}
            >
              <Trash2Icon aria-hidden />
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            variant="outline"
            className="h-8"
            aria-label={`Enter ${entryName} for ${itemName}`}
            onClick={onEnter}
          >
            <EnterIcon aria-hidden />
            {enterLabel}
          </Button>
        )}
      </div>
    </li>
  );
};
