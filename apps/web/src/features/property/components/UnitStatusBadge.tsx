import { Badge } from "@/shared/components/ui/badge";
import { cn } from "@/shared/lib/utils";
import type { UnitStatus } from "../types/property";
import { UNIT_STATUS_LABELS } from "../utils/propertyLabels";

const STATUS_CLASSES: Record<UnitStatus, string> = {
  OCCUPIED: "bg-brand/15 text-brand-foreground",
  VACANT: "bg-mango/25 text-warning",
  MAINTENANCE: "bg-destructive/10 text-destructive",
  UNLISTED: "bg-muted text-muted-foreground",
};

interface IUnitStatusBadgeProps {
  status: UnitStatus;
}

export const UnitStatusBadge = ({ status }: IUnitStatusBadgeProps) => {
  return (
    <Badge variant="secondary" className={cn(STATUS_CLASSES[status])}>
      {UNIT_STATUS_LABELS[status]}
    </Badge>
  );
};
