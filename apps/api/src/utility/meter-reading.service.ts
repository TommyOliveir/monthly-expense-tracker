import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MeterUtility, Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import {
  addMonths,
  endOfMonth,
  getManilaToday,
  toCalendarDate,
} from '@/common/dates/calendar-date';
import { getChargeStatus } from '@/payment/charge-response';
import { SaveMeterReadingDto } from './dto/save-meter-reading.dto';
import {
  UTILITY_CHARGE_KINDS,
  describeUtilityCharge,
  getUsage,
  getUtilityAmount,
  getUtilityDueDate,
  leaseCovers,
} from './meter-rules';

const METER_UTILITIES = [MeterUtility.ELECTRICITY, MeterUtility.WATER];

const METER_NAMES: Record<MeterUtility, string> = {
  ELECTRICITY: 'electric',
  WATER: 'water',
};

// The last rate and reading are suggested from this far back at most.
const SUGGESTION_MONTHS = 12;

const READING_INCLUDE = {
  charge: { include: { payments: { select: { amount: true } } } },
} satisfies Prisma.MeterReadingInclude;

type ReadingWithCharge = Prisma.MeterReadingGetPayload<{
  include: typeof READING_INCLUDE;
}>;

const LEASE_SELECT = {
  id: true,
  unitId: true,
  dueDay: true,
  startDate: true,
  endDate: true,
  endedOn: true,
  tenant: { select: { id: true, fullName: true } },
} satisfies Prisma.LeaseSelect;

type MeterLease = Prisma.LeaseGetPayload<{ select: typeof LEASE_SELECT }>;

interface IMeteredUnit {
  hasElectricMeter: boolean;
  hasWaterMeter: boolean;
}

interface IRowFilter {
  unitId: string;
  utility: MeterUtility;
}

interface IChargeTarget {
  userId: string;
  utility: MeterUtility;
  year: number;
  month: number;
  readOn: Date;
  previous: Prisma.Decimal;
  current: Prisma.Decimal;
  rate: Prisma.Decimal;
  lease: Pick<MeterLease, 'id' | 'dueDay'> | null;
  // Chosen by the owner; null means with the next rent.
  dueDate: Date | null;
  chargeId: string | null;
}

function hasMeter(unit: IMeteredUnit, utility: MeterUtility) {
  return utility === MeterUtility.ELECTRICITY
    ? unit.hasElectricMeter
    : unit.hasWaterMeter;
}

// Months strictly before (year, month), back to `from`.
function earlierPeriodsWhere(year: number, month: number, from: Date) {
  const fromYear = from.getUTCFullYear();
  const fromMonth = from.getUTCMonth() + 1;
  return {
    AND: [
      {
        OR: [
          { periodYear: { lt: year } },
          { periodYear: year, periodMonth: { lt: month } },
        ],
      },
      {
        OR: [
          { periodYear: { gt: fromYear } },
          { periodYear: fromYear, periodMonth: { gte: fromMonth } },
        ],
      },
    ],
  } satisfies Prisma.MeterReadingWhereInput;
}

// Leases on a unit never overlap, so the latest one started by that day is
// the only one that can cover it. `leases` is newest first.
function findLeaseOn(leases: MeterLease[], on: Date) {
  const latest = leases.find((lease) => lease.startDate <= on);
  return latest && leaseCovers(latest, on) ? latest : null;
}

function toReadingResponse(reading: ReadingWithCharge) {
  const usage = getUsage(reading.previousReading, reading.currentReading);
  return {
    id: reading.id,
    readOn: reading.readOn,
    previousReading: Number(reading.previousReading),
    currentReading: Number(reading.currentReading),
    rate: Number(reading.rate),
    usage: Number(usage),
    amount: Number(getUtilityAmount(usage, reading.rate)),
  };
}

function toBillResponse(
  charge: NonNullable<ReadingWithCharge['charge']>,
  today: Date,
) {
  const { amountPaid, balance, status } = getChargeStatus(
    charge,
    charge.payments,
    today,
  );
  return {
    id: charge.id,
    dueDate: charge.dueDate,
    amountDue: Number(charge.amountDue),
    amountPaid: Number(amountPaid),
    balance: Number(balance),
    status,
  };
}

@Injectable()
export class MeterReadingService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * One row per metered unit and utility: the month's reading if there is
   * one, what to pre-fill otherwise, the lease that gets the bill, and the
   * bill's status.
   */
  findForMonth(userId: string, year: number, month: number) {
    return this.buildMonth(userId, year, month);
  }

  /**
   * Saves the month's reading and keeps its bill in line: the lease covering
   * the reading day is billed usage × rate, due on its next due day. Without
   * a lease, or without usage, the reading is kept but not billed.
   */
  async save(userId: string, dto: SaveMeterReadingDto) {
    const { unitId, utility, year, month } = dto;
    const readOn = toCalendarDate(dto.readOn);
    if (readOn < new Date(Date.UTC(year, month - 1, 1))) {
      throw new BadRequestException(
        "Read the meter on or after the first day of the month it's for.",
      );
    }
    if (readOn > getManilaToday()) {
      throw new BadRequestException("A reading can't be in the future.");
    }
    const dueDate = dto.dueDate ? toCalendarDate(dto.dueDate) : null;
    if (dueDate && dueDate < readOn) {
      throw new BadRequestException(
        "The bill can't be due before the meter was read.",
      );
    }
    const previous = new Prisma.Decimal(dto.previousReading);
    const current = new Prisma.Decimal(dto.currentReading);
    const rate = new Prisma.Decimal(dto.rate);
    if (current.lt(previous)) {
      throw new BadRequestException(
        "The new reading can't be lower than the previous one.",
      );
    }

    await this.prisma.$transaction(async (tx) => {
      // Locked, so two saves for one unit can't bill it twice.
      await tx.$queryRaw`SELECT 1 FROM "units" WHERE "id" = ${unitId} AND "userId" = ${userId} FOR UPDATE`;
      const unit = await tx.unit.findFirst({
        where: { id: unitId, userId },
        select: { hasElectricMeter: true, hasWaterMeter: true },
      });
      if (!unit) throw new NotFoundException('Unit not found.');

      const key = {
        unitId_utility_periodYear_periodMonth: {
          unitId,
          utility,
          periodYear: year,
          periodMonth: month,
        },
      };
      const existing = await tx.meterReading.findUnique({
        where: key,
        select: { chargeId: true },
      });
      // A reading already saved can still be corrected after the meter is
      // turned off.
      if (!existing && !hasMeter(unit, utility)) {
        throw new BadRequestException(
          `Turn on this unit's ${METER_NAMES[utility]} meter first.`,
        );
      }

      const latestLease = await tx.lease.findFirst({
        where: { userId, unitId, startDate: { lte: readOn } },
        orderBy: { startDate: 'desc' },
        select: LEASE_SELECT,
      });
      const lease = latestLease ? findLeaseOn([latestLease], readOn) : null;

      const chargeId = await this.syncCharge(tx, {
        userId,
        utility,
        year,
        month,
        readOn,
        previous,
        current,
        rate,
        lease,
        dueDate,
        chargeId: existing?.chargeId ?? null,
      });
      const fields = {
        readOn,
        previousReading: previous,
        currentReading: current,
        rate,
        chargeId,
      };
      await tx.meterReading.upsert({
        where: key,
        create: {
          ...fields,
          userId,
          unitId,
          utility,
          periodYear: year,
          periodMonth: month,
        },
        update: fields,
      });
    });

    const { rows } = await this.buildMonth(userId, year, month, {
      unitId,
      utility,
    });
    return rows[0];
  }

  /** Deletes the reading and its bill, unless the bill has payments. */
  async remove(userId: string, id: string) {
    await this.prisma.$transaction(async (tx) => {
      const reading = await tx.meterReading.findFirst({
        where: { id, userId },
        select: { chargeId: true },
      });
      if (!reading) throw new NotFoundException('Meter reading not found.');

      const { chargeId } = reading;
      if (chargeId) {
        await tx.$queryRaw`SELECT 1 FROM "charges" WHERE "id" = ${chargeId} FOR UPDATE`;
        const payments = await tx.payment.count({ where: { chargeId } });
        if (payments > 0) {
          throw new ConflictException(
            "This reading's bill has payments. Delete them first.",
          );
        }
      }
      await tx.meterReading.delete({ where: { id } });
      if (chargeId) await tx.charge.delete({ where: { id: chargeId } });
    });
    return { id };
  }

  // Creates, updates or removes the reading's bill; returns its id, or null
  // when nothing is billed.
  private async syncCharge(
    tx: Prisma.TransactionClient,
    target: IChargeTarget,
  ) {
    const { lease, utility, previous, current, rate, readOn } = target;
    const amount = getUtilityAmount(getUsage(previous, current), rate);
    const billTo = lease && amount.gt(0) ? lease : null;

    let charge: { id: string; leaseId: string | null } | null = null;
    if (target.chargeId) {
      // Locked against payments being recorded at the same time.
      await tx.$queryRaw`SELECT 1 FROM "charges" WHERE "id" = ${target.chargeId} FOR UPDATE`;
      const found = await tx.charge.findUnique({
        where: { id: target.chargeId },
        include: { payments: { select: { amount: true } } },
      });
      if (found) {
        const amountPaid = found.payments.reduce(
          (sum, payment) => sum.plus(payment.amount),
          new Prisma.Decimal(0),
        );
        if (amountPaid.gt(0) && found.leaseId !== lease?.id) {
          throw new ConflictException(
            'This bill has payments from its tenant, and on that day the unit has no lease or another one. Delete the payments first.',
          );
        }
        if (amountPaid.gt(amount)) {
          throw new BadRequestException(
            `Payments already add up to ${amountPaid.toFixed(2)}. Delete one first to lower the amount.`,
          );
        }
        charge = found;
      }
    }

    if (charge && charge.leaseId !== billTo?.id) {
      await tx.charge.delete({ where: { id: charge.id } });
      charge = null;
    }
    if (!billTo) return null;

    const data = {
      description: describeUtilityCharge(utility, previous, current, rate),
      amountDue: amount,
      dueDate: target.dueDate ?? getUtilityDueDate(readOn, billTo.dueDay),
    };
    if (charge) {
      await tx.charge.update({ where: { id: charge.id }, data });
      return charge.id;
    }
    const created = await tx.charge.create({
      data: {
        ...data,
        kind: UTILITY_CHARGE_KINDS[utility],
        periodYear: target.year,
        periodMonth: target.month,
        userId: target.userId,
        leaseId: billTo.id,
      },
      select: { id: true },
    });
    return created.id;
  }

  private async buildMonth(
    userId: string,
    year: number,
    month: number,
    only?: IRowFilter,
  ) {
    const first = new Date(Date.UTC(year, month - 1, 1));
    const today = getManilaToday();
    const last = endOfMonth(first);
    // Readings can't be in the future, so this month's default is today.
    const suggestedReadOn = today < last ? today : last;
    const period = { periodYear: year, periodMonth: month };

    const units = await this.prisma.unit.findMany({
      where: {
        userId,
        ...(only && { id: only.unitId }),
        OR: [
          { hasElectricMeter: true },
          { hasWaterMeter: true },
          { meterReadings: { some: period } },
        ],
      },
      select: {
        id: true,
        label: true,
        hasElectricMeter: true,
        hasWaterMeter: true,
        property: { select: { id: true, name: true } },
      },
      orderBy: [{ property: { name: 'asc' } }, { label: 'asc' }],
    });
    if (units.length === 0) return { year, month, suggestedReadOn, rows: [] };

    const unitIds = { in: units.map((unit) => unit.id) };
    const [readings, earlier, leases] = await Promise.all([
      this.prisma.meterReading.findMany({
        where: { userId, unitId: unitIds, ...period },
        include: READING_INCLUDE,
      }),
      this.prisma.meterReading.findMany({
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
        select: {
          unitId: true,
          utility: true,
          currentReading: true,
          rate: true,
        },
      }),
      // Readings fall on or after the 1st, so leases over by then don't count.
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
        select: LEASE_SELECT,
      }),
    ]);

    // The last rate the owner used for this utility: on the unit, else on
    // another unit of the same property (readings this month first).
    const suggestRate = (
      unitId: string,
      propertyId: string,
      utility: MeterUtility,
    ) => {
      const own = earlier.find(
        (reading) => reading.unitId === unitId && reading.utility === utility,
      );
      if (own) return Number(own.rate);
      const siblings = new Set(
        units
          .filter((unit) => unit.property.id === propertyId)
          .map((unit) => unit.id),
      );
      const sibling = [...readings, ...earlier].find(
        (reading) =>
          siblings.has(reading.unitId) && reading.utility === utility,
      );
      return sibling ? Number(sibling.rate) : null;
    };

    const rows = units.flatMap((unit) => {
      const unitReadings = readings.filter(
        (reading) => reading.unitId === unit.id,
      );
      const unitLeases = leases.filter((lease) => lease.unitId === unit.id);

      return METER_UTILITIES.filter(
        (utility) =>
          (!only || only.utility === utility) &&
          (hasMeter(unit, utility) ||
            unitReadings.some((reading) => reading.utility === utility)),
      ).map((utility) => {
        const reading =
          unitReadings.find((candidate) => candidate.utility === utility) ??
          null;
        const before = earlier.find(
          (candidate) =>
            candidate.unitId === unit.id && candidate.utility === utility,
        );
        const billedLease = reading?.charge
          ? unitLeases.find((lease) => lease.id === reading.charge?.leaseId)
          : undefined;
        const lease =
          billedLease ??
          findLeaseOn(unitLeases, reading?.readOn ?? suggestedReadOn);

        return {
          unit: { id: unit.id, label: unit.label, property: unit.property },
          utility,
          reading: reading ? toReadingResponse(reading) : null,
          suggestedPrevious: before ? Number(before.currentReading) : null,
          suggestedRate: suggestRate(unit.id, unit.property.id, utility),
          // dueDay lets the form suggest when the bill is due.
          lease: lease
            ? { id: lease.id, dueDay: lease.dueDay, tenant: lease.tenant }
            : null,
          bill: reading?.charge ? toBillResponse(reading.charge, today) : null,
        };
      });
    });

    return { year, month, suggestedReadOn, rows };
  }
}
