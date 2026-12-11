import {
  BedDoubleIcon,
  FileSignatureIcon,
  type LucideIcon,
} from "lucide-react";
import type { BookingKind } from "@/features/rentals/shared/types/booking";

interface IBookingKindStyle {
  label: string;
  Icon: LucideIcon;
  badgeClass: string;
  iconClass: string;
  // The stripe on a lease's or stay's card or row, next to `border-l-4`.
  stripeClass: string;
}

// Monthly leases are teal and short stays violet, wherever they appear, with
// the icons of the "Add lease" and "Book stay" buttons.
export const BOOKING_KINDS: Record<BookingKind, IBookingKindStyle> = {
  LEASE: {
    label: "Monthly lease",
    Icon: FileSignatureIcon,
    badgeClass: "bg-brand/12 text-brand-foreground",
    iconClass: "text-brand",
    stripeClass: "border-l-brand",
  },
  STAY: {
    label: "Short stay",
    Icon: BedDoubleIcon,
    badgeClass: "bg-stay/12 text-stay",
    iconClass: "text-stay",
    stripeClass: "border-l-stay",
  },
};
