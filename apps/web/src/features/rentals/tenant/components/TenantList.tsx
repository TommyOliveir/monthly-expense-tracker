import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { BookingKindBadge } from "@/features/rentals/shared/components/BookingKindBadge";
import { describeBookingDates } from "@/features/rentals/shared/lib/describeBookingDates";
import { getPersonHref } from "@/features/rentals/shared/lib/personHref";
import { PersonName } from "@/features/rentals/shared/components/PersonName";
import { UnitName } from "@/features/rentals/shared/components/UnitName";
import type { ITenantListItem } from "../types/tenant";

interface ITenantListProps {
  tenants: ITenantListItem[];
}

interface ITenantBookingLineProps {
  tenant: ITenantListItem;
}

const TenantBookingLine = ({ tenant }: ITenantBookingLineProps) => {
  const isCurrent = tenant.currentBooking !== null;
  const booking = tenant.currentBooking ?? tenant.nextBooking;
  if (!booking) {
    return (
      <span>
        {tenant.type === "GUEST" ? "No current stay" : "No current lease"}
      </span>
    );
  }

  return (
    <>
      {!isCurrent && <span>Next:</span>}
      <BookingKindBadge kind={booking.kind} />
      <span className="min-w-0 truncate">
        <UnitName
          label={booking.unit.label}
          propertyName={booking.unit.property.name}
        />
        , {describeBookingDates(booking, isCurrent)}
      </span>
    </>
  );
};

export const TenantList = ({ tenants }: ITenantListProps) => {
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {tenants.map((tenant) => (
        <li key={tenant.id}>
          <Link
            href={getPersonHref(tenant.type, tenant.id)}
            className="flex items-center gap-4 px-4 py-3 outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              {/* No link of its own: the whole row links to them. */}
              <PersonName name={tenant.fullName} />
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                <span>{tenant.phone} ·</span>
                <TenantBookingLine tenant={tenant} />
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
