import { Badge } from "@/shared/components/ui/badge";
import { cn } from "@/shared/lib/utils";
import type { ChargeStatus } from "../types/payment";
import { CHARGE_STATUS_LABELS } from "../utils/paymentLabels";

const STATUS_CLASSES: Record<ChargeStatus, string> = {
  PAID: "bg-success/15 text-success",
  PARTIAL: "bg-mango/25 text-warning",
  UNPAID: "bg-muted text-muted-foreground",
  OVERDUE: "bg-destructive/10 text-destructive",
};

interface IChargeStatusBadgeProps {
  status: ChargeStatus;
}

export const ChargeStatusBadge = ({ status }: IChargeStatusBadgeProps) => {
  return (
    <Badge variant="secondary" className={cn(STATUS_CLASSES[status])}>
      {CHARGE_STATUS_LABELS[status]}
    </Badge>
  );
};
