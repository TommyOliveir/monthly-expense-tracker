import { type Prisma, UnitStatus } from '@prisma/client';
import {
  liveBookingsInclude,
  summarizeBookings,
} from '@/booking/booking-timeline';

type UnitWithBookings = Prisma.UnitGetPayload<{
  include: ReturnType<typeof liveBookingsInclude>;
}>;

function toNumberOrNull(value: Prisma.Decimal | null) {
  return value === null ? null : Number(value);
}

// Prisma returns Decimal, which JSON-serializes to a string; the API sends
// numbers (see toExpenseResponse). "Occupied" is never stored: a unit is
// occupied while a lease or stay covers today, otherwise it shows the status
// set by hand.
export function toUnitResponse(unit: UnitWithBookings, today: Date) {
  const { leases, stays, ...fields } = unit;
  const { current, next } = summarizeBookings(leases, stays, today);
  const manualStatus =
    fields.status === UnitStatus.OCCUPIED ? UnitStatus.VACANT : fields.status;

  return {
    ...fields,
    status: current ? UnitStatus.OCCUPIED : manualStatus,
    // What the owner set, for the edit form.
    manualStatus,
    areaSqm: toNumberOrNull(fields.areaSqm),
    defaultMonthlyRent: toNumberOrNull(fields.defaultMonthlyRent),
    defaultNightlyRate: toNumberOrNull(fields.defaultNightlyRate),
    currentBooking: current,
    nextBooking: next,
  };
}
