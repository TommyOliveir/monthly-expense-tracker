import { Badge } from "@/shared/components/ui/badge";
import { cn } from "@/shared/lib/utils";
import type { MaintenanceStatus } from "../types/maintenance";
import { STATUS_LABELS } from "../utils/maintenanceLabels";

const STATUS_CLASSES: Record<MaintenanceStatus, string> = {
  OPEN: "bg-mango/25 text-warning",
  ASSIGNED: "bg-brand/15 text-brand-foreground",
  IN_PROGRESS: "bg-brand/15 text-brand-foreground",
  DONE: "bg-success/15 text-success",
  CANCELLED: "bg-muted text-muted-foreground",
};

interface IMaintenanceStatusBadgeProps {
  status: MaintenanceStatus;
}

export const MaintenanceStatusBadge = ({
  status,
}: IMaintenanceStatusBadgeProps) => {
  return (
    <Badge variant="secondary" className={cn(STATUS_CLASSES[status])}>
      {STATUS_LABELS[status]}
    </Badge>
  );
};
