import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ChargeKind, Prisma, type Lease, type Stay } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import {
  addDays,
  addMonths,
  endOfMonth,
  getManilaToday,
  toCalendarDate,
} from '@/common/dates/calendar-date';
import { buildLeaseCharges, buildStayCharge } from './charge-schedule';
import {
  CHARGE_INCLUDE,
  getChargeStatus,
  toChargeResponse,
} from './charge-response';
import { CreateChargeDto } from './dto/create-charge.dto';
import { UpdateChargeDto } from './dto/update-charge.dto';

// Charges are created when a month is first looked at, at most this far ahead.
const MAX_MONTHS_AHEAD = 12;

const DUE_SOON_DEFAULT_DAYS = 7;

type LeaseChargeKey = `${ChargeKind}:${number}-${number}`;

// The deposit is one per lease, whatever month it falls in.
function toLeaseChargeKey(charge: {
  kind: ChargeKind;
  periodYear?: number | null;
  periodMonth?: number | null;
}): LeaseChargeKey | 'DEPOSIT' {
  if (charge.kind === ChargeKind.DEPOSIT) return 'DEPOSIT';
  return `${charge.kind}:${charge.periodYear ?? 0}-${charge.periodMonth ?? 0}`;
}

@Injectable()
export class ChargeService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates the rent, deposit and stay charges due up to `through` that
   * don't exist yet. Safe to run again: the unique keys skip existing ones.
   */
  async ensureChargesThrough(userId: string, through: Date) {
    const [leases, stays] = await Promise.all([
      this.prisma.lease.findMany({
        where: { userId, startDate: { lte: through } },
      }),
      this.prisma.stay.findMany({
        where: { userId, checkIn: { lte: through } },
      }),
    ]);
    const data = [
      ...leases.flatMap((lease) => buildLeaseCharges(lease, through)),
      ...stays.map(buildStayCharge),
    ];
    if (data.length > 0) {
      await this.prisma.charge.createMany({ data, skipDuplicates: true });
    }
  }

  /**
   * Brings a lease's charges in line with its terms after it is created,
   * edited or ended. Unpaid charges not due yet follow the new terms, unpaid
   * ones outside the term go, and paid or past-due charges stay as history.
   */
  async syncLeaseCharges(
    tx: Prisma.TransactionClient,
    lease: Lease,
    today: Date,
  ) {
    const existing = await tx.charge.findMany({
      where: {
        leaseId: lease.id,
        kind: { in: [ChargeKind.RENT, ChargeKind.DEPOSIT] },
      },
      include: { _count: { select: { payments: true } } },
    });
    // Look as far ahead as charges already exist, so each one is compared.
    const horizon = existing.reduce(
      (latest, charge) => (charge.dueDate > latest ? charge.dueDate : latest),
      endOfMonth(today),
    );
    const expected = new Map(
      buildLeaseCharges(lease, horizon).map((charge) => [
        toLeaseChargeKey(charge),
        charge,
      ]),
    );

    const staleIds: string[] = [];
    for (const charge of existing) {
      const target = expected.get(toLeaseChargeKey(charge));
      const hasPayments = charge._count.payments > 0;
      if (!target) {
        if (!hasPayments) staleIds.push(charge.id);
        continue;
      }
      // A paid deposit keeps its amount but moves with the start date, so the
      // unique key still finds it.
      const followsTerms = !hasPayments && charge.dueDate >= today;
      const isDeposit = charge.kind === ChargeKind.DEPOSIT;
      if (!followsTerms && !isDeposit) continue;
      const amountDue =
        followsTerms && !charge.amountDue.equals(target.amountDue)
          ? target.amountDue
          : undefined;
      const moved = charge.dueDate.getTime() !== target.dueDate.getTime();
      if (!amountDue && !moved) continue;
      await tx.charge.update({
        where: { id: charge.id },
        data: {
          amountDue,
          dueDate: target.dueDate,
          periodYear: target.periodYear,
          periodMonth: target.periodMonth,
        },
      });
    }
    if (staleIds.length > 0) {
      await tx.charge.deleteMany({ where: { id: { in: staleIds } } });
    }

    const due = buildLeaseCharges(lease, endOfMonth(today));
    if (due.length > 0) {
      await tx.charge.createMany({ data: due, skipDuplicates: true });
    }
  }

  /** A stay's one charge always matches its dates and rates. */
  async syncStayCharge(tx: Prisma.TransactionClient, stay: Stay) {
    const charge = buildStayCharge(stay);
    const existing = await tx.charge.findFirst({
      where: { stayId: stay.id, kind: ChargeKind.STAY },
      select: { id: true },
    });
    if (!existing) {
      await tx.charge.create({ data: charge });
      return;
    }
    await tx.charge.update({
      where: { id: existing.id },
      data: {
        dueDate: charge.dueDate,
        periodYear: charge.periodYear,
        periodMonth: charge.periodMonth,
        amountDue: charge.amountDue,
      },
    });
  }

  /**
   * Creates the charges due up to the end of the month that `first` starts,
   * but never more than MAX_MONTHS_AHEAD past today.
   */
  async ensureChargesForMonth(userId: string, first: Date) {
    const last = endOfMonth(first);
    const limit = endOfMonth(addMonths(getManilaToday(), MAX_MONTHS_AHEAD));
    await this.ensureChargesThrough(userId, last < limit ? last : limit);
  }

  /** Charges due in one month (Manila calendar). */
  async findForMonth(userId: string, year: number, month: number) {
    const today = getManilaToday();
    const first = new Date(Date.UTC(year, month - 1, 1));
    const last = endOfMonth(first);
    await this.ensureChargesForMonth(userId, first);

    const charges = await this.prisma.charge.findMany({
      where: { userId, dueDate: { gte: first, lte: last } },
      include: CHARGE_INCLUDE,
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
    });
    return charges.map((charge) => toChargeResponse(charge, today));
  }

  /** Unpaid charges that are overdue or due within `days`, oldest first. */
  async findDue(userId: string, days = DUE_SOON_DEFAULT_DAYS) {
    const today = getManilaToday();
    const through = addDays(today, days);
    await this.ensureChargesThrough(userId, through);

    // A charge is unpaid while its payments add up to less than it.
    const unpaid = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT c."id"
      FROM "charges" c
      LEFT JOIN "payments" p ON p."chargeId" = c."id"
      WHERE c."userId" = ${userId} AND c."dueDate" <= ${through}
      GROUP BY c."id"
      HAVING COALESCE(SUM(p."amount"), 0) < c."amountDue"
    `;
    if (unpaid.length === 0) return [];

    const charges = await this.prisma.charge.findMany({
      where: { id: { in: unpaid.map(({ id }) => id) } },
      include: CHARGE_INCLUDE,
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
    });
    return charges.map((charge) => toChargeResponse(charge, today));
  }

  /** Every charge of one lease, including the current month's rent. */
  async findForLease(userId: string, leaseId: string) {
    const lease = await this.prisma.lease.findFirst({
      where: { id: leaseId, userId },
    });
    if (!lease) {
      throw new NotFoundException('Lease not found.');
    }
    const today = getManilaToday();
    // A lease starting later shows its move-in charges already.
    const through = endOfMonth(
      lease.startDate > today ? lease.startDate : today,
    );
    const due = buildLeaseCharges(lease, through);
    if (due.length > 0) {
      await this.prisma.charge.createMany({ data: due, skipDuplicates: true });
    }
    return this.findForBooking({ leaseId }, today);
  }

  async findForStay(userId: string, stayId: string) {
    const stay = await this.prisma.stay.findFirst({
      where: { id: stayId, userId },
    });
    if (!stay) {
      throw new NotFoundException('Stay not found.');
    }
    await this.prisma.charge.createMany({
      data: [buildStayCharge(stay)],
      skipDuplicates: true,
    });
    return this.findForBooking({ stayId }, getManilaToday());
  }

  private async findForBooking(where: Prisma.ChargeWhereInput, today: Date) {
    const charges = await this.prisma.charge.findMany({
      where,
      include: CHARGE_INCLUDE,
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
    });
    return charges.map((charge) => toChargeResponse(charge, today));
  }

  private async findOwnedWithDetails(userId: string, id: string) {
    const charge = await this.prisma.charge.findFirst({
      where: { id, userId },
      include: CHARGE_INCLUDE,
    });
    if (!charge) {
      throw new NotFoundException('Charge not found.');
    }
    return charge;
  }

  // Rent, deposit and stay charges follow their lease or stay, and utility
  // bills their meter reading or internet bill; only bills added by hand can
  // be edited or deleted.
  private assertIsOther(kind: ChargeKind) {
    if (kind === ChargeKind.ELECTRICITY || kind === ChargeKind.WATER) {
      throw new ConflictException(
        'Electricity and water bills follow their meter reading. Change the reading on the Utilities page instead.',
      );
    }
    if (kind === ChargeKind.INTERNET) {
      throw new ConflictException(
        'Internet bills follow the month you entered. Change it on the Utilities page instead.',
      );
    }
    if (kind !== ChargeKind.OTHER) {
      throw new ConflictException(
        'Rent, deposit and stay charges follow their lease or stay. Edit that instead.',
      );
    }
  }

  async create(userId: string, dto: CreateChargeDto) {
    const { leaseId, stayId, description, amount, dueDate } = dto;
    if (Boolean(leaseId) === Boolean(stayId)) {
      throw new BadRequestException(
        'Choose the lease or the stay this charge is for.',
      );
    }
    if (leaseId) {
      const lease = await this.prisma.lease.findFirst({
        where: { id: leaseId, userId },
        select: { id: true },
      });
      if (!lease) throw new NotFoundException('Lease not found.');
    } else {
      const stay = await this.prisma.stay.findFirst({
        where: { id: stayId, userId },
        select: { id: true },
      });
      if (!stay) throw new NotFoundException('Stay not found.');
    }

    const charge = await this.prisma.charge.create({
      data: {
        kind: ChargeKind.OTHER,
        description,
        amountDue: amount,
        dueDate: toCalendarDate(dueDate),
        userId,
        leaseId,
        stayId,
      },
      include: CHARGE_INCLUDE,
    });
    return toChargeResponse(charge, getManilaToday());
  }

  async update(userId: string, id: string, dto: UpdateChargeDto) {
    const charge = await this.findOwnedWithDetails(userId, id);
    this.assertIsOther(charge.kind);
    const today = getManilaToday();
    if (dto.amount !== undefined) {
      const { amountPaid } = getChargeStatus(charge, charge.payments, today);
      if (amountPaid.gt(dto.amount)) {
        throw new BadRequestException(
          `Payments already add up to ${amountPaid.toFixed(2)}. Delete one first to lower the amount.`,
        );
      }
    }

    const updated = await this.prisma.charge.update({
      where: { id },
      data: {
        description: dto.description,
        amountDue: dto.amount,
        dueDate: dto.dueDate ? toCalendarDate(dto.dueDate) : undefined,
      },
      include: CHARGE_INCLUDE,
    });
    return toChargeResponse(updated, today);
  }

  async remove(userId: string, id: string) {
    const charge = await this.findOwnedWithDetails(userId, id);
    this.assertIsOther(charge.kind);
    if (charge.payments.length > 0) {
      throw new ConflictException(
        'This charge has payments. Delete them first.',
      );
    }
    await this.prisma.charge.delete({ where: { id } });
    return { id };
  }
}
