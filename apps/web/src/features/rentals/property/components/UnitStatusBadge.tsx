import { Badge } from "@/shared/components/ui/badge";
import { cn } from "@/shared/lib/utils";
import type { UnitStatus } from "../types/property";
import { UNIT_STATUS_LABELS } from "../utils/propertyLabels";

const STATUS_CLASSES: Record<UnitStatus, string> = {
  // Green like "Paid": slate is for monthly leases (BookingKindBadge).
  OCCUPIED: "bg-success/15 text-success",
  VACANT: "bg-mango/25 text-warning",
  MAINTENANCE: "bg-destructive/10 text-destructive",
  UNLISTED: "bg-muted text-muted-foreground",
};

interface IUnitStatusBadgeProps {
  status: UnitStatus;
  // How many units have this status, shown before the label (PropertyCard).
  count?: number;
}

export const UnitStatusBadge = ({ status, count }: IUnitStatusBadgeProps) => {
  return (
    <Badge variant="secondary" className={cn(STATUS_CLASSES[status])}>
      {count !== undefined && (
        // The space keeps "2 Occupied" readable for screen readers.
        <>
          <span className="font-semibold tabular-nums">{count}</span>{" "}
        </>
      )}
      {UNIT_STATUS_LABELS[status]}
    </Badge>
  );
};
