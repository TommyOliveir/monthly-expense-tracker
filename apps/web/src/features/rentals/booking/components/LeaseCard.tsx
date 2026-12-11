import type { ReactNode } from "react";
import Link from "next/link";
import { CalendarXIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/utils";
import { formatCurrency, formatManilaDate } from "@/shared/lib/format";
import { BookingKindBadge } from "@/features/rentals/shared/components/BookingKindBadge";
import { BOOKING_KINDS } from "@/features/rentals/shared/constants/bookingKinds";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import type { ILeaseWithUnit } from "../types/booking";
import { LEASE_STATE_LABELS, type LeaseState } from "../utils/bookingLabels";

const STATE_CLASSES: Record<LeaseState, string> = {
  // Green like "Occupied": the "Monthly lease" tag beside it is teal.
  CURRENT: "bg-success/15 text-success",
  UPCOMING: "bg-mango/25 text-warning",
  EXPIRED: "bg-destructive/10 text-destructive",
  ENDED: "bg-muted text-muted-foreground",
  TERMINATED: "bg-muted text-muted-foreground",
};

interface ILeaseCardProps {
  lease: ILeaseWithUnit;
  state: LeaseState;
  onEdit: () => void;
  onEnd: () => void;
  onDelete: () => void;
  // The lease's payments and documents.
  children?: ReactNode;
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function describeTerm(lease: ILeaseWithUnit) {
  const start = formatManilaDate(lease.startDate);
  if (lease.endedOn) return `${start} – ${formatManilaDate(lease.endedOn)}`;
  if (lease.endDate) return `${start} – ${formatManilaDate(lease.endDate)}`;
  return `From ${start}, month-to-month`;
}

export const LeaseCard = ({
  lease,
  state,
  onEdit,
  onEnd,
  onDelete,
  children,
}: ILeaseCardProps) => {
  const isActive = lease.status === "ACTIVE";

  return (
    <Card
      className={cn("gap-4 border-l-4 p-5", BOOKING_KINDS.LEASE.stripeClass)}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <BookingKindBadge kind="LEASE" />
            <Link
              href={`/properties/${lease.unit.property.id}`}
              className="font-medium underline-offset-4 hover:underline"
            >
              Unit {lease.unit.label} · {lease.unit.property.name}
            </Link>
            <Badge variant="secondary" className={cn(STATE_CLASSES[state])}>
              {LEASE_STATE_LABELS[state]}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">{describeTerm(lease)}</p>
        </div>
        <div className="flex gap-1">
          {isActive && (
            <>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Edit lease"
                onClick={onEdit}
              >
                <PencilIcon aria-hidden />
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8"
                onClick={onEnd}
              >
                <CalendarXIcon aria-hidden />
                End lease
              </Button>
            </>
          )}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Delete lease"
            onClick={onDelete}
          >
            <Trash2Icon aria-hidden />
          </Button>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">Rent</dt>
          <dd className="font-medium tabular-nums">
            {formatCurrency(lease.monthlyRent, RENT_CURRENCY)}/mo
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Due</dt>
          <dd className="font-medium">Day {lease.dueDay}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Advance</dt>
          <dd className="font-medium">
            {plural(lease.advanceMonths, "month")}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Deposit</dt>
          <dd className="font-medium tabular-nums">
            {formatCurrency(lease.depositAmount, RENT_CURRENCY)}
          </dd>
        </div>
      </dl>

      {lease.notes && (
        <p className="text-sm whitespace-pre-line">{lease.notes}</p>
      )}

      {children}
    </Card>
  );
};
