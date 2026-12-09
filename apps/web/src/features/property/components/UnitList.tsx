import { PencilIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { formatCurrency } from "@/shared/lib/format";
import type { IUnit } from "../types/property";
import { RENT_CURRENCY } from "../utils/propertyLabels";
import { UnitStatusBadge } from "./UnitStatusBadge";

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
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span className="font-medium">Unit {unit.label}</span>
                <UnitStatusBadge status={unit.status} />
              </div>
              {details && (
                <span className="text-sm text-muted-foreground">{details}</span>
              )}
            </div>
            {rent && (
              <span className="text-sm font-medium tabular-nums">{rent}</span>
            )}
            <div className="flex gap-1">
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
