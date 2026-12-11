import Link from "next/link";
import {
  EllipsisVerticalIcon,
  ImageIcon,
  PencilIcon,
  PhoneIcon,
  ReceiptTextIcon,
  Trash2Icon,
} from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { formatCurrency, formatManilaDate } from "@/shared/lib/format";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import type {
  IMaintenanceRequest,
  MaintenancePriority,
  MaintenanceStatus,
} from "../types/maintenance";
import { PRIORITY_LABELS, TRADE_LABELS } from "../utils/maintenanceLabels";
import { canBillTenant, getStatusActions } from "../utils/maintenanceRequests";
import { MaintenanceStatusBadge } from "./MaintenanceStatusBadge";
import { getPersonHref } from "@/features/rentals/shared/lib/personHref";

export interface IRequestCardActions {
  onStatusChange: (
    request: IMaintenanceRequest,
    status: MaintenanceStatus,
  ) => void;
  onEdit: (request: IMaintenanceRequest) => void;
  onViewPhotos: (request: IMaintenanceRequest) => void;
  onBill: (request: IMaintenanceRequest) => void;
  onDelete: (request: IMaintenanceRequest) => void;
}

interface IRequestCardProps extends IRequestCardActions {
  request: IMaintenanceRequest;
  // The board's columns already say the status.
  showStatus: boolean;
}

// Normal priority shows no badge.
const PRIORITY_CLASSES: Record<
  Exclude<MaintenancePriority, "NORMAL">,
  string
> = {
  URGENT: "bg-destructive/10 text-destructive",
  LOW: "bg-muted text-muted-foreground",
};

/** "Reported Mar 5 · Scheduled Mar 8" or "Reported Mar 5 · Done Mar 9" */
function describeDates(request: IMaintenanceRequest) {
  const parts = [`Reported ${formatManilaDate(request.reportedOn)}`];
  if (request.completedOn) {
    parts.push(`Done ${formatManilaDate(request.completedOn)}`);
  } else if (request.scheduledOn) {
    parts.push(`Scheduled ${formatManilaDate(request.scheduledOn)}`);
  }
  return parts.join(" · ");
}

function describeCost(request: IMaintenanceRequest) {
  if (request.cost === null) return null;
  const cost = formatCurrency(request.cost, RENT_CURRENCY);
  return request.costPaidOn
    ? `${cost} · paid ${formatManilaDate(request.costPaidOn)}`
    : `${cost} · not paid yet`;
}

export const RequestCard = ({
  request,
  showStatus,
  onStatusChange,
  onEdit,
  onViewPhotos,
  onBill,
  onDelete,
}: IRequestCardProps) => {
  const [primaryAction, ...otherActions] = getStatusActions(request);
  const { unit, assignee, tenant } = request;
  const cost = describeCost(request);

  return (
    <article
      aria-label={request.title}
      className="flex flex-col gap-2 rounded-xl border bg-card p-4"
    >
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <h3 className="font-medium">{request.title}</h3>
          {request.priority !== "NORMAL" && (
            <Badge
              variant="secondary"
              className={PRIORITY_CLASSES[request.priority]}
            >
              {PRIORITY_LABELS[request.priority]}
            </Badge>
          )}
          {showStatus && <MaintenanceStatusBadge status={request.status} />}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`More for ${request.title}`}
              />
            }
          >
            <EllipsisVerticalIcon aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {otherActions.map((action) => (
              <DropdownMenuItem
                key={action.status}
                className="h-9"
                onClick={() => onStatusChange(request, action.status)}
              >
                {action.label}
              </DropdownMenuItem>
            ))}
            {otherActions.length > 0 && <DropdownMenuSeparator />}
            <DropdownMenuItem className="h-9" onClick={() => onEdit(request)}>
              <PencilIcon aria-hidden />
              Edit
            </DropdownMenuItem>
            {canBillTenant(request) && (
              <DropdownMenuItem className="h-9" onClick={() => onBill(request)}>
                <ReceiptTextIcon aria-hidden />
                Bill tenant
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              variant="destructive"
              className="h-9"
              onClick={() => onDelete(request)}
            >
              <Trash2Icon aria-hidden />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <p className="text-sm text-muted-foreground">
        <Link
          href={`/properties/${unit.property.id}`}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Unit {unit.label}
        </Link>{" "}
        · {unit.property.name}
      </p>
      <p className="text-sm text-muted-foreground">{describeDates(request)}</p>

      {assignee && (
        <p className="flex flex-wrap items-center gap-x-2 text-sm">
          <span>
            {assignee.name}
            <span className="text-muted-foreground">
              {" "}
              · {TRADE_LABELS[assignee.trade]}
            </span>
          </span>
          <a
            href={`tel:${assignee.phone}`}
            className="inline-flex items-center gap-1 text-brand-foreground underline-offset-4 hover:underline"
          >
            <PhoneIcon aria-hidden className="size-3.5" />
            {assignee.phone}
          </a>
        </p>
      )}
      {tenant && (
        <p className="text-sm text-muted-foreground">
          Reported by{" "}
          <Link
            href={getPersonHref(tenant.type, tenant.id)}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {tenant.fullName}
          </Link>
        </p>
      )}
      {(cost || request.chargeId) && (
        <p className="text-sm tabular-nums">
          {cost}
          {request.chargeId && (
            <span className="text-muted-foreground">
              {cost && " · "}billed to the tenant
            </span>
          )}
        </p>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          size="sm"
          variant="outline"
          className="h-8"
          onClick={() => onStatusChange(request, primaryAction.status)}
        >
          {primaryAction.label}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-8"
          onClick={() => onViewPhotos(request)}
        >
          <ImageIcon aria-hidden />
          Photos
        </Button>
      </div>
    </article>
  );
};
