import { ConflictException } from '@nestjs/common';
import { LeaseStatus, type Prisma } from '@prisma/client';

interface IBookingWindow {
  unitId: string;
  // First day of the new booking.
  from: Date;
  // First free day after it (lease: endDate + 1, stay: checkOut);
  // null for an open-ended lease.
  until: Date | null;
  // The booking being edited, so it doesn't conflict with itself.
  ignoreLeaseId?: string;
  ignoreStayId?: string;
}

function formatDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

/**
 * Throws 409 when another lease or stay on the unit overlaps the window.
 * Must run inside the transaction that writes the booking: it locks the
 * unit's row first, so two overlapping saves at the same moment can't both
 * pass the check.
 */
export async function assertUnitIsFree(
  tx: Prisma.TransactionClient,
  window: IBookingWindow,
) {
  const { unitId, from, until, ignoreLeaseId, ignoreStayId } = window;

  await tx.$queryRaw`SELECT 1 FROM "units" WHERE "id" = ${unitId} FOR UPDATE`;

  const lease = await tx.lease.findFirst({
    where: {
      unitId,
      ...(ignoreLeaseId && { id: { not: ignoreLeaseId } }),
      ...(until && { startDate: { lt: until } }),
      OR: [
        {
          status: LeaseStatus.ACTIVE,
          OR: [{ endDate: null }, { endDate: { gte: from } }],
        },
        { status: { not: LeaseStatus.ACTIVE }, endedOn: { gte: from } },
      ],
    },
    include: { tenant: { select: { fullName: true } } },
  });
  if (lease) {
    throw new ConflictException(
      `The unit is leased to ${lease.tenant.fullName} from ${formatDay(lease.startDate)}${
        lease.endDate ? ` to ${formatDay(lease.endDate)}` : ''
      }.`,
    );
  }

  const stay = await tx.stay.findFirst({
    where: {
      unitId,
      ...(ignoreStayId && { id: { not: ignoreStayId } }),
      checkOut: { gt: from },
      ...(until && { checkIn: { lt: until } }),
    },
    include: { tenant: { select: { fullName: true } } },
  });
  if (stay) {
    throw new ConflictException(
      `The unit is booked for ${stay.tenant.fullName} from ${formatDay(stay.checkIn)} to ${formatDay(stay.checkOut)}.`,
    );
  }
}
