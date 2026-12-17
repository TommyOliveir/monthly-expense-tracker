import { Badge } from "@/shared/components/ui/badge";
import { cn } from "@/shared/lib/utils";
import { BOOKING_KINDS } from "@/features/rentals/shared/constants/bookingKinds";
import type { BookingKind } from "@/features/rentals/shared/types/booking";

interface IBookingKindBadgeProps {
  kind: BookingKind;
}

/** "Monthly lease" in slate or "Short stay" in violet. */
export const BookingKindBadge = ({ kind }: IBookingKindBadgeProps) => {
  const { label, Icon, badgeClass } = BOOKING_KINDS[kind];

  return (
    <Badge variant="secondary" className={cn(badgeClass)}>
      <Icon aria-hidden data-icon="inline-start" />
      {label}
    </Badge>
  );
};
