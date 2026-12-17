import { IdCardIcon, MailIcon, PhoneIcon } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { cn } from "@/shared/lib/utils";
import { DetailChip } from "@/features/rentals/shared/components/DetailChip";
import { DetailPageHeader } from "@/features/rentals/shared/components/DetailPageHeader";
import { BOOKING_KINDS } from "@/features/rentals/shared/constants/bookingKinds";
import type { TenantType } from "@/features/rentals/shared/types/booking";
import type { ITenant } from "../types/tenant";
import { describeGovId, TENANT_TYPE_TEXT } from "../utils/tenantLabels";

interface ITenantProfileHeaderProps {
  tenant: ITenant;
  onEdit: () => void;
  onDelete: () => void;
}

interface IProfileLook {
  panelClass: string;
  badgeClass: string;
}

// Slate for tenants and violet for guests: the colors of leases and stays.
const PROFILE_LOOKS: Record<TenantType, IProfileLook> = {
  TENANT: {
    panelClass: "border-lease/25 bg-lease/8",
    badgeClass: BOOKING_KINDS.LEASE.badgeClass,
  },
  GUEST: {
    panelClass: "border-stay/25 bg-stay/8",
    badgeClass: BOOKING_KINDS.STAY.badgeClass,
  },
};

/** The top of a tenant's or guest's page: who they are and how to reach them. */
export const TenantProfileHeader = ({
  tenant,
  onEdit,
  onDelete,
}: ITenantProfileHeaderProps) => {
  const look = PROFILE_LOOKS[tenant.type];
  const { singular, Icon } = TENANT_TYPE_TEXT[tenant.type];
  const govId = describeGovId(tenant);

  return (
    <DetailPageHeader
      panelClass={look.panelClass}
      badge={
        <Badge
          variant="secondary"
          className={cn("capitalize", look.badgeClass)}
        >
          <Icon aria-hidden data-icon="inline-start" />
          {singular}
        </Badge>
      }
      title={tenant.fullName}
      onEdit={onEdit}
      onDelete={onDelete}
    >
      <ul aria-label="Contact details" className="flex flex-wrap gap-2">
        <DetailChip href={`tel:${tenant.phone}`}>
          <PhoneIcon aria-hidden />
          {tenant.phone}
        </DetailChip>
        {tenant.email && (
          <DetailChip href={`mailto:${tenant.email}`}>
            <MailIcon aria-hidden />
            <span className="truncate">{tenant.email}</span>
          </DetailChip>
        )}
        {govId && (
          <DetailChip>
            <IdCardIcon aria-hidden />
            {govId}
          </DetailChip>
        )}
      </ul>
      {tenant.notes && (
        <p className="max-w-prose text-sm whitespace-pre-line">
          {tenant.notes}
        </p>
      )}
    </DetailPageHeader>
  );
};
