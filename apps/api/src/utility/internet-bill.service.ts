import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ChargeKind, Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import {
  addMonths,
  endOfMonth,
  getManilaToday,
  toCalendarDate,
} from '@/common/dates/calendar-date';
import { SaveInternetBillDto } from './dto/save-internet-bill.dto';
import {
  UTILITY_CHARGE_INCLUDE,
  UTILITY_LEASE_SELECT,
  assertChargeHasNoPayments,
  earlierPeriodsWhere,
  findLeaseOn,
  findLeaseToBill,
  hasLeaseInMonth,
  syncUtilityCharge,
  toBillResponse,
  toRowLease,
} from './utility-billing';

// The last amount is suggested from this far back at most.
const SUGGESTION_MONTHS = 12;

const BILL_INCLUDE = {
  charge: UTILITY_CHARGE_INCLUDE,
} satisfies Prisma.InternetBillInclude;

type BillWithCharge = Prisma.InternetBillGetPayload<{
  include: typeof BILL_INCLUDE;
}>;

const MONTH_NAME = new Intl.DateTimeFormat('en-PH', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** The charge's description, e.g. "Internet for March 2027". */
export function describeInternetCharge(year: number, month: number) {
  return `Internet for ${MONTH_NAME.format(new Date(Date.UTC(year, month - 1, 1)))}`;
}

function toEntryResponse(bill: BillWithCharge) {
  return {
    id: bill.id,
    billedOn: bill.billedOn,
    amount: Number(bill.amount),
  };
}

@Injectable()
export class InternetBillService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * One row per unit with internet: the month's bill if there is one, the
   * last amount to pre-fill otherwise, the lease that gets the charge, and
   * the charge's status.
   */
  findForMonth(userId: string, year: number, month: number) {
    return this.buildMonth(userId, year, month);
  }

  /**
   * Saves the month's internet bill and keeps its charge in line: the lease
   * covering billedOn is charged the amount, due on its next due day unless
   * the owner picks a date. Without a lease, or for 0, the bill is kept but
   * not charged.
   */
  async save(userId: string, dto: SaveInternetBillDto) {
    const { unitId, year, month } = dto;
    const billedOn = toCalendarDate(dto.billedOn);
    if (billedOn < new Date(Date.UTC(year, month - 1, 1))) {
      throw new BadRequestException(
        "Bill it on or after the first day of the month it's for.",
      );
    }
    if (billedOn > getManilaToday()) {
      throw new BadRequestException("The bill date can't be in the future.");
    }
    const dueDate = dto.dueDate ? toCalendarDate(dto.dueDate) : null;
    if (dueDate && dueDate < billedOn) {
      throw new BadRequestException(
        "The bill can't be due before the day it's billed.",
      );
    }
    const amount = new Prisma.Decimal(dto.amount);

    await this.prisma.$transaction(async (tx) => {
      // Locked, so two saves for one unit can't charge it twice.
      await tx.$queryRaw`SELECT 1 FROM "units" WHERE "id" = ${unitId} AND "userId" = ${userId} FOR UPDATE`;
      const unit = await tx.unit.findFirst({
        where: { id: unitId, userId },
        select: { hasInternet: true },
      });
      if (!unit) throw new NotFoundException('Unit not found.');

      const key = {
        unitId_periodYear_periodMonth: {
          unitId,
          periodYear: year,
          periodMonth: month,
        },
      };
      const existing = await tx.internetBill.findUnique({
        where: key,
        select: { chargeId: true },
      });
      // A bill already saved can still be corrected after internet is
      // turned off for the unit.
      if (!existing && !unit.hasInternet) {
        throw new BadRequestException("Turn on this unit's internet first.");
      }

      const latestLease = await tx.lease.findFirst({
        where: { userId, unitId, startDate: { lte: billedOn } },
        orderBy: { startDate: 'desc' },
        select: UTILITY_LEASE_SELECT,
      });
      const lease = latestLease ? findLeaseOn([latestLease], billedOn) : null;

      const chargeId = await syncUtilityCharge(tx, {
        userId,
        kind: ChargeKind.INTERNET,
        year,
        month,
        amount,
        description: describeInternetCharge(year, month),
        billedOn,
        lease,
        dueDate,
        chargeId: existing?.chargeId ?? null,
      });
      const fields = { billedOn, amount, chargeId };
      await tx.internetBill.upsert({
        where: key,
        create: {
          ...fields,
          userId,
          unitId,
          periodYear: year,
          periodMonth: month,
        },
        update: fields,
      });
    });

    const { rows } = await this.buildMonth(userId, year, month, unitId);
    return rows[0];
  }

  /** Deletes the bill and its charge, unless the charge has payments. */
  async remove(userId: string, id: string) {
    await this.prisma.$transaction(async (tx) => {
      const bill = await tx.internetBill.findFirst({
        where: { id, userId },
        select: { chargeId: true },
      });
      if (!bill) throw new NotFoundException('Internet bill not found.');

      const { chargeId } = bill;
      if (chargeId) {
        await assertChargeHasNoPayments(
          tx,
          chargeId,
          'This internet bill has payments. Delete them first.',
        );
      }
      await tx.internetBill.delete({ where: { id } });
      if (chargeId) await tx.charge.delete({ where: { id: chargeId } });
    });
    return { id };
  }

  private async buildMonth(
    userId: string,
    year: number,
    month: number,
    onlyUnitId?: string,
  ) {
    const first = new Date(Date.UTC(year, month - 1, 1));
    const today = getManilaToday();
    const last = endOfMonth(first);
    // Bills can't be dated in the future, so this month's default is today.
    const suggestedBilledOn = today < last ? today : last;
    const period = { periodYear: year, periodMonth: month };

    const units = await this.prisma.unit.findMany({
      where: {
        userId,
        ...(onlyUnitId && { id: onlyUnitId }),
        OR: [{ hasInternet: true }, { internetBills: { some: period } }],
      },
      select: {
        id: true,
        label: true,
        property: { select: { id: true, name: true } },
      },
      orderBy: [{ property: { name: 'asc' } }, { label: 'asc' }],
    });
    if (units.length === 0) return { year, month, suggestedBilledOn, rows: [] };

    const unitIds = { in: units.map((unit) => unit.id) };
    const [bills, earlier, leases] = await Promise.all([
      this.prisma.internetBill.findMany({
        where: { userId, unitId: unitIds, ...period },
        include: BILL_INCLUDE,
      }),
      this.prisma.internetBill.findMany({
        where: {
          userId,
          unitId: unitIds,
          ...earlierPeriodsWhere(
            year,
            month,
            addMonths(first, -SUGGESTION_MONTHS),
          ),
        },
        orderBy: [{ periodYear: 'desc' }, { periodMonth: 'desc' }],
        select: { unitId: true, amount: true },
      }),
      // Bills fall on or after the 1st, so leases over by then don't count.
      this.prisma.lease.findMany({
        where: {
          userId,
          unitId: unitIds,
          startDate: { lte: today },
          OR: [
            { endedOn: { gte: first } },
            {
              endedOn: null,
              OR: [{ endDate: null }, { endDate: { gte: first } }],
            },
          ],
        },
        orderBy: { startDate: 'desc' },
        select: UTILITY_LEASE_SELECT,
      }),
    ]);

    const rows = units.flatMap((unit) => {
      const bill = bills.find((candidate) => candidate.unitId === unit.id);
      const unitLeases = leases.filter((lease) => lease.unitId === unit.id);
      // Listed while someone rents the unit; a saved bill stays listed
      // either way, so it can still be corrected or deleted.
      if (!bill && !hasLeaseInMonth(unitLeases, last)) return [];
      const before = earlier.find((candidate) => candidate.unitId === unit.id);
      const chargedLease = bill?.charge
        ? unitLeases.find((lease) => lease.id === bill.charge?.leaseId)
        : undefined;
      let lease = chargedLease ?? null;
      if (!lease) {
        lease = bill
          ? findLeaseOn(unitLeases, bill.billedOn)
          : findLeaseToBill(unitLeases, suggestedBilledOn);
      }

      return [
        {
          unit: { id: unit.id, label: unit.label, property: unit.property },
          entry: bill ? toEntryResponse(bill) : null,
          suggestedAmount: before ? Number(before.amount) : null,
          lease: lease ? toRowLease(lease) : null,
          bill: bill?.charge ? toBillResponse(bill.charge, today) : null,
        },
      ];
    });

    return { year, month, suggestedBilledOn, rows };
  }
}
