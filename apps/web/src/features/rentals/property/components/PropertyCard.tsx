import Link from "next/link";
import { MapPinIcon } from "lucide-react";
import { Card } from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/utils";
import type { IProperty } from "../types/property";
import { formatPropertyAddress } from "../utils/propertyLabels";
import { PROPERTY_TYPE_STYLES } from "../utils/propertyTypeStyles";
import { summarizeUnits } from "../utils/summarizeUnits";
import { PropertyTypeBadge } from "./PropertyTypeBadge";

interface IPropertyCardProps {
  property: IProperty;
}

function describeUnits({
  total,
  occupied,
  vacant,
}: ReturnType<typeof summarizeUnits>) {
  if (total === 0) return "No units yet";
  const units = total === 1 ? "1 unit" : `${total} units`;
  return `${units} · ${occupied} occupied · ${vacant} vacant`;
}

export const PropertyCard = ({ property }: IPropertyCardProps) => {
  const summary = summarizeUnits(property.units);
  const { Icon, toneClass } = PROPERTY_TYPE_STYLES[property.type];

  return (
    <Link
      href={`/properties/${property.id}`}
      // Fills its list item, so every card is as wide as the column.
      className="flex-1 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Card className="h-full gap-3 p-5 transition-colors hover:border-brand/40">
        <div className="flex items-start justify-between gap-3">
          <span
            aria-hidden
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-lg",
              toneClass,
            )}
          >
            <Icon className="size-5" />
          </span>
          <PropertyTypeBadge type={property.type} showIcon={false} />
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-lg font-medium">{property.name}</h2>
          <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
            <MapPinIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            {formatPropertyAddress(property)}
          </p>
        </div>
        <p className="mt-auto text-sm font-medium">{describeUnits(summary)}</p>
      </Card>
    </Link>
  );
};
