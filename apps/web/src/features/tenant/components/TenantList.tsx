import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { describeBookingDates } from "@/shared/lib/describeBookingDates";
import type { ITenantBooking, ITenantListItem } from "../types/tenant";

interface ITenantListProps {
  tenants: ITenantListItem[];
}

function describeBooking(booking: ITenantBooking, isCurrent: boolean) {
  const { unit } = booking;
  return `Unit ${unit.label} · ${unit.property.name}, ${describeBookingDates(booking, isCurrent)}`;
}

function describeTenantStatus(tenant: ITenantListItem) {
  if (tenant.currentBooking) {
    return describeBooking(tenant.currentBooking, true);
  }
  if (tenant.nextBooking) {
    return `Next: ${describeBooking(tenant.nextBooking, false)}`;
  }
  return "No current lease or stay";
}

export const TenantList = ({ tenants }: ITenantListProps) => {
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {tenants.map((tenant) => (
        <li key={tenant.id}>
          <Link
            href={`/tenants/${tenant.id}`}
            className="flex items-center gap-4 px-4 py-3 outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-medium">{tenant.fullName}</span>
              <span className="truncate text-sm text-muted-foreground">
                {tenant.phone} · {describeTenantStatus(tenant)}
              </span>
            </div>
            <ChevronRightIcon
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
};
