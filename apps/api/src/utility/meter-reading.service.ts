import {
  BadRequestException,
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
import { SaveMeterReadingDto } from './dto/save-meter-reading.dto';
import {
  UTILITY_CHARGE_KINDS,
  describeUtilityCharge,
  getUsage,
  getUtilityAmount,
} from './meter-rules';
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

const METER_UTILITIES = [MeterUtility.ELECTRICITY, MeterUtility.WATER];

const METER_NAMES: Record<MeterUtility, string> = {
  ELECTRICITY: 'electric',
  WATER: 'water',
};

// The last rate and reading are suggested from this far back at most.
const SUGGESTION_MONTHS = 12;

const READING_INCLUDE = {
  charge: UTILITY_CHARGE_INCLUDE,
} satisfies Prisma.MeterReadingInclude;

type ReadingWithCharge = Prisma.MeterReadingGetPayload<{
  include: typeof READING_INCLUDE;
}>;

interface IMeteredUnit {
  hasElectricMeter: boolean;
  hasWaterMeter: boolean;
}

interface IRowFilter {
  unitId: string;
  utility: MeterUtility;
}

function hasMeter(unit: IMeteredUnit, utility: MeterUtility) {
  return utility === MeterUtility.ELECTRICITY
    ? unit.hasElectricMeter
    : unit.hasWaterMeter;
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
        select: UTILITY_LEASE_SELECT,
      });
      const lease = latestLease ? findLeaseOn([latestLease], readOn) : null;

      const chargeId = await syncUtilityCharge(tx, {
        userId,
        kind: UTILITY_CHARGE_KINDS[utility],
        year,
        month,
        amount: getUtilityAmount(getUsage(previous, current), rate),
        description: describeUtilityCharge(utility, previous, current, rate),
        billedOn: readOn,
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
        await assertChargeHasNoPayments(
          tx,
          chargeId,
          "This reading's bill has payments. Delete them first.",
        );
      }
      await tx.meterReading.delete({ where: { id } });
      if (chargeId) await tx.charge.delete({ where: { id: chargeId } });
    });
    return { id };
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
        select: UTILITY_LEASE_SELECT,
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
      const isRented = hasLeaseInMonth(unitLeases, last);

      // A meter is listed while someone rents the unit; a saved reading
      // stays listed either way, so it can still be corrected or deleted.
      return METER_UTILITIES.filter(
        (utility) =>
          (!only || only.utility === utility) &&
          ((isRented && hasMeter(unit, utility)) ||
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
        let lease = billedLease ?? null;
        if (!lease) {
          lease = reading
            ? findLeaseOn(unitLeases, reading.readOn)
            : findLeaseToBill(unitLeases, suggestedReadOn);
        }

        return {
          unit: { id: unit.id, label: unit.label, property: unit.property },
          utility,
          reading: reading ? toReadingResponse(reading) : null,
          suggestedPrevious: before ? Number(before.currentReading) : null,
          suggestedRate: suggestRate(unit.id, unit.property.id, utility),
          lease: lease ? toRowLease(lease) : null,
          bill: reading?.charge ? toBillResponse(reading.charge, today) : null,
        };
      });
    });

    return { year, month, suggestedReadOn, rows };
  }
}
