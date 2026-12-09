import Link from "next/link";
import { PencilIcon, Trash2Icon } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { formatCurrency, formatManilaDate } from "@/shared/lib/format";
import type { IStayWithUnit } from "../types/booking";
import { STAY_SOURCE_LABELS } from "../utils/bookingLabels";
import { countNights, toDateInput } from "../utils/calendarDate";
import { RENT_CURRENCY } from "@/shared/constants/rentCurrency";

interface IStayListProps {
  stays: IStayWithUnit[];
  today: string;
  onEdit: (stay: IStayWithUnit) => void;
  onDelete: (stay: IStayWithUnit) => void;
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
}: IStayListProps) => {
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {stays.map((stay) => {
        const nights = countNights(
          toDateInput(stay.checkIn),
          toDateInput(stay.checkOut),
        );
        const total = nights * stay.nightlyRate + stay.cleaningFee;
        const isPast = toDateInput(stay.checkOut) <= today;
        return (
          <li
            key={stay.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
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
            <div className="flex gap-1">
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
          </li>
        );
      })}
    </ul>
  );
};
