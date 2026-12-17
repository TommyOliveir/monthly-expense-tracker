import Link from "next/link";
import { PencilIcon, Trash2Icon, WrenchIcon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { formatCurrency } from "@/shared/lib/format";
import { BookingKindBadge } from "@/features/rentals/shared/components/BookingKindBadge";
import { describeBookingDates } from "@/features/rentals/shared/lib/describeBookingDates";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import type { IBookingSummary } from "@/features/rentals/shared/types/booking";
import type { IUnit } from "../types/property";
import { UnitStatusBadge } from "./UnitStatusBadge";
import { getBookerHref } from "@/features/rentals/shared/lib/personHref";
import { UnitName } from "@/features/rentals/shared/components/UnitName";
import { PersonName } from "@/features/rentals/shared/components/PersonName";

interface IUnitListProps {
  units: IUnit[];
  onEdit: (unit: IUnit) => void;
  onDelete: (unit: IUnit) => void;
}

function describeBedrooms(bedrooms: number | null) {
  if (bedrooms === null) return null;
  return bedrooms === 0 ? "Studio" : `${bedrooms} BR`;
}

function describeUnit(unit: IUnit) {
  return [
    unit.floor !== null ? `Floor ${unit.floor}` : null,
    unit.areaSqm !== null ? `${unit.areaSqm} m²` : null,
    describeBedrooms(unit.bedrooms),
    unit.furnished ? "Furnished" : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

function describeOpenRepairs(count: number) {
  return count === 1 ? "1 open repair" : `${count} open repairs`;
}

function describeRent(unit: IUnit) {
  return [
    unit.defaultMonthlyRent !== null
      ? `${formatCurrency(unit.defaultMonthlyRent, RENT_CURRENCY)}/mo`
      : null,
    unit.defaultNightlyRate !== null
      ? `${formatCurrency(unit.defaultNightlyRate, RENT_CURRENCY)}/night`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

interface IBookingLineProps {
  label: string;
  booking: IBookingSummary;
  isCurrent: boolean;
}

const BookingLine = ({ label, booking, isCurrent }: IBookingLineProps) => {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      {label}
      <BookingKindBadge kind={booking.kind} />
      <span>
        <PersonName
          name={booking.tenantName}
          href={getBookerHref(booking.kind, booking.tenantId)}
        />{" "}
        · {describeBookingDates(booking, isCurrent)}
      </span>
    </span>
  );
};

export const UnitList = ({ units, onEdit, onDelete }: IUnitListProps) => {
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {units.map((unit) => {
        const details = describeUnit(unit);
        const rent = describeRent(unit);
        return (
          <li
            key={unit.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
          >
            <div className="flex min-w-0 grow basis-full flex-col sm:basis-0 gap-0.5">
              <div className="flex items-center gap-2">
                {/* The property is the page this list is on. */}
                <UnitName label={unit.label} />
                <UnitStatusBadge status={unit.status} />
              </div>
              {details && (
                <span className="text-sm text-muted-foreground">{details}</span>
              )}
              {unit.currentBooking && (
                <BookingLine
                  label="Now:"
                  booking={unit.currentBooking}
                  isCurrent
                />
              )}
              {unit.nextBooking && (
                <BookingLine
                  label="Next:"
                  booking={unit.nextBooking}
                  isCurrent={false}
                />
              )}
              {unit.openRepairs > 0 && (
                <Link
                  href={`/maintenance?unit=${unit.id}`}
                  className="inline-flex items-center gap-1 text-sm text-destructive underline-offset-4 hover:underline"
                >
                  <WrenchIcon aria-hidden className="size-3.5" />
                  {describeOpenRepairs(unit.openRepairs)}
                </Link>
              )}
            </div>
            {rent && (
              <span className="text-sm font-medium tabular-nums">{rent}</span>
            )}
            <div className="ml-auto flex gap-1">
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Edit unit ${unit.label}`}
                onClick={() => onEdit(unit)}
              >
                <PencilIcon aria-hidden />
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Delete unit ${unit.label}`}
                onClick={() => onDelete(unit)}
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
