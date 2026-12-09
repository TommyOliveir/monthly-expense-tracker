import { type Prisma, UnitStatus } from '@prisma/client';
import {
  liveBookingsInclude,
  summarizeBookings,
} from '@/booking/booking-timeline';
import { OPEN_MAINTENANCE_STATUSES } from '@/maintenance/maintenance-rules';

// What toUnitResponse needs: the live bookings and the open repairs count.
export function unitInclude(today: Date) {
  return {
    ...liveBookingsInclude(today),
    _count: {
      select: {
        maintenanceRequests: {
          where: { status: { in: OPEN_MAINTENANCE_STATUSES } },
        },
      },
    },
  } satisfies Prisma.UnitInclude;
}

type UnitWithBookings = Prisma.UnitGetPayload<{
  include: ReturnType<typeof unitInclude>;
}>;

function toNumberOrNull(value: Prisma.Decimal | null) {
  return value === null ? null : Number(value);
}

// Prisma returns Decimal, which JSON-serializes to a string; the API sends
// numbers (see toExpenseResponse). "Occupied" is never stored: a unit is
// occupied while a lease or stay covers today, otherwise it shows the status
// set by hand.
export function toUnitResponse(unit: UnitWithBookings, today: Date) {
  const { leases, stays, _count, ...fields } = unit;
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
    // Repairs not yet done or cancelled; the status stays what the owner set.
    openRepairs: _count.maintenanceRequests,
  };
}
