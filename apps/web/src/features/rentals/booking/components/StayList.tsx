import { type ReactNode, useState } from "react";
import Link from "next/link";
import {
  ChevronDownIcon,
  PencilIcon,
  Trash2Icon,
  WalletIcon,
} from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { formatCurrency, formatManilaDate } from "@/shared/lib/format";
import { countNights, toDateInput } from "@/shared/lib/calendarDate";
import { cn } from "@/shared/lib/utils";
import { BookingKindBadge } from "@/features/rentals/shared/components/BookingKindBadge";
import { BOOKING_KINDS } from "@/features/rentals/shared/constants/bookingKinds";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import type { IStayWithUnit } from "../types/booking";
import { STAY_SOURCE_LABELS } from "../utils/bookingLabels";

interface IStayListProps {
  stays: IStayWithUnit[];
  today: string;
  onEdit: (stay: IStayWithUnit) => void;
  onDelete: (stay: IStayWithUnit) => void;
  // The stay's charges and payments, shown when its row is opened.
  renderPayments: (stay: IStayWithUnit) => ReactNode;
}

function describeWhen(stay: IStayWithUnit, today: string) {
  if (toDateInput(stay.checkOut) <= today) return "Past";
  return toDateInput(stay.checkIn) <= today ? "Staying now" : "Upcoming";
}

export const StayList = ({
  stays,
  today,
  onEdit,
  onDelete,
  renderPayments,
}: IStayListProps) => {
  // One stay's payments at a time, fetched when opened.
  const [openStayId, setOpenStayId] = useState<string | null>(null);

  return (
    <ul className="divide-y overflow-hidden rounded-xl border bg-card">
      {stays.map((stay) => {
        const nights = countNights(
          toDateInput(stay.checkIn),
          toDateInput(stay.checkOut),
        );
        const total = nights * stay.nightlyRate + stay.cleaningFee;
        const isPast = toDateInput(stay.checkOut) <= today;
        const isOpen = openStayId === stay.id;
        return (
          <li
            key={stay.id}
            className={cn(
              "flex flex-wrap items-center gap-x-4 gap-y-2 border-l-4 px-4 py-3",
              BOOKING_KINDS.STAY.stripeClass,
            )}
          >
            <div className="flex min-w-0 grow basis-full flex-col sm:basis-0 gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <BookingKindBadge kind="STAY" />
                <Link
                  href={`/properties/${stay.unit.property.id}`}
                  className="font-medium underline-offset-4 hover:underline"
                >
                  Unit {stay.unit.label} · {stay.unit.property.name}
                </Link>
                <Badge variant="outline">{describeWhen(stay, today)}</Badge>
              </div>
              <span className="text-sm text-muted-foreground">
                {formatManilaDate(stay.checkIn)} →{" "}
                {formatManilaDate(stay.checkOut)} · {nights}{" "}
                {nights === 1 ? "night" : "nights"} · {stay.guests}{" "}
                {stay.guests === 1 ? "guest" : "guests"} ·{" "}
                {STAY_SOURCE_LABELS[stay.source]}
              </span>
            </div>
            <span className="text-sm font-medium tabular-nums">
              {formatCurrency(total, RENT_CURRENCY)}
            </span>
            <div className="ml-auto flex gap-1">
              <Button
                size="sm"
                variant="ghost"
                className="h-8"
                aria-expanded={isOpen}
                onClick={() => setOpenStayId(isOpen ? null : stay.id)}
              >
                <WalletIcon aria-hidden />
                Payments
                <ChevronDownIcon
                  aria-hidden
                  className={
                    isOpen
                      ? "rotate-180 transition-transform"
                      : "transition-transform"
                  }
                />
              </Button>
              {!isPast && (
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Edit stay from ${formatManilaDate(stay.checkIn)}`}
                  onClick={() => onEdit(stay)}
                >
                  <PencilIcon aria-hidden />
                </Button>
              )}
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Delete stay from ${formatManilaDate(stay.checkIn)}`}
                onClick={() => onDelete(stay)}
              >
                <Trash2Icon aria-hidden />
              </Button>
            </div>
            {isOpen && (
              <div className="basis-full pt-1">{renderPayments(stay)}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
};
