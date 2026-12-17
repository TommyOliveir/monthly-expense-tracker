import Link from "next/link";
import { LightbulbIcon, MapPinIcon } from "lucide-react";
import { Card } from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/utils";
import type { IProperty } from "../types/property";
import { formatPropertyAddress } from "../utils/propertyLabels";
import { PROPERTY_TYPE_STYLES } from "../utils/propertyTypeStyles";
import { summarizeUnits } from "../utils/summarizeUnits";
import { PropertyTypeBadge } from "./PropertyTypeBadge";
import { UnitStatusBadge } from "./UnitStatusBadge";

interface IPropertyCardProps {
  property: IProperty;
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
        {summary.total === 0 ? (
          <p className="mt-auto flex gap-2 rounded-lg bg-accent p-3 text-sm">
            <LightbulbIcon
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-warning"
            />
            <span>
              <span className="font-medium">Next step: add a unit.</span> Open
              this property to add each room, unit or whole house you rent out.
              Then you can add tenants and track rent.
            </span>
          </p>
        ) : (
          <div className="mt-auto flex flex-col gap-2 border-t pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-baseline gap-1.5">
                <span className="font-display text-2xl leading-none font-medium tabular-nums">
                  {summary.total}
                </span>{" "}
                <span className="text-sm text-muted-foreground">
                  {summary.total === 1 ? "unit" : "units"}
                </span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {/* A zero is left out, so only real counts get a color. */}
                {summary.occupied > 0 && (
                  <UnitStatusBadge status="OCCUPIED" count={summary.occupied} />
                )}
                {summary.vacant > 0 && (
                  <UnitStatusBadge status="VACANT" count={summary.vacant} />
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Open this property to add more units.
            </p>
          </div>
        )}
      </Card>
    </Link>
  );
};
