import { LeaseStatus, type Prisma } from '@prisma/client';

const TENANT_NAME = { select: { id: true, fullName: true } } as const;

// Active leases that haven't run past their end date: current or future.
export function liveLeaseWhere(today: Date) {
  return {
    status: LeaseStatus.ACTIVE,
    OR: [{ endDate: null }, { endDate: { gte: today } }],
  } satisfies Prisma.LeaseWhereInput;
}

// Stays that haven't checked out yet: current or future.
export function liveStayWhere(today: Date) {
  return { checkOut: { gt: today } } satisfies Prisma.StayWhereInput;
}

// Bookings don't overlap, so the first two of each are enough to find the
// current one and the next one.
export function liveBookingsInclude(today: Date) {
  return {
    leases: {
      where: liveLeaseWhere(today),
      orderBy: { startDate: 'asc' },
      take: 2,
      include: { tenant: TENANT_NAME },
    },
    stays: {
      where: liveStayWhere(today),
      orderBy: { checkIn: 'asc' },
      take: 2,
      include: { tenant: TENANT_NAME },
    },
  } satisfies Prisma.UnitInclude;
}

type LiveLease = {
  id: string;
  startDate: Date;
  endDate: Date | null;
  tenant: { id: string; fullName: string };
};

type LiveStay = {
  id: string;
  checkIn: Date;
  checkOut: Date;
  tenant: { id: string; fullName: string };
};

type BookingSummary = {
  kind: 'LEASE' | 'STAY';
  id: string;
  tenantId: string;
  tenantName: string;
  from: Date;
  // Lease: last day (null = open-ended). Stay: check-out day.
  to: Date | null;
};

function fromLease(lease: LiveLease): BookingSummary {
  return {
    kind: 'LEASE',
    id: lease.id,
    tenantId: lease.tenant.id,
    tenantName: lease.tenant.fullName,
    from: lease.startDate,
    to: lease.endDate,
  };
}

function fromStay(stay: LiveStay): BookingSummary {
  return {
    kind: 'STAY',
    id: stay.id,
    tenantId: stay.tenant.id,
    tenantName: stay.tenant.fullName,
    from: stay.checkIn,
    to: stay.checkOut,
  };
}

/**
 * Who is in the unit today, and who comes next. Expects only live bookings
 * (liveLeaseWhere / liveStayWhere), so anything that started is current.
 */
export function summarizeBookings(
  leases: LiveLease[],
  stays: LiveStay[],
  today: Date,
) {
  const bookings = [...leases.map(fromLease), ...stays.map(fromStay)].sort(
    (a, b) => a.from.getTime() - b.from.getTime(),
  );
  const current = bookings.find((booking) => booking.from <= today) ?? null;
  const next = bookings.find((booking) => booking.from > today) ?? null;
  return { current, next };
}
