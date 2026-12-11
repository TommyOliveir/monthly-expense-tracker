import { Injectable } from '@nestjs/common';
import { ChargeKind, Prisma, UnitStatus } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { ChargeService } from '@/payment/charge.service';
import { addDays, daysBetween } from '@/common/dates/calendar-date';
import {
  buildMonthTotals,
  countBookedNights,
  getMonthWindow,
  sumPaidInMonth,
  type IMonthWindow,
} from './dashboard-math';

// The chart shows the selected month and the five before it.
const SERIES_MONTHS = 6;

// Utility bills (sub-meters and internet) pass the owner's own bill on to
// tenants, so they are shown on their own instead of as income.
const UTILITY_KINDS = new Set<ChargeKind>([
  ChargeKind.ELECTRICITY,
  ChargeKind.WATER,
  ChargeKind.INTERNET,
]);

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly charges: ChargeService,
  ) {}

  /**
   * One month of the rentals at a glance. Income is cash received that month
   * (deposits excluded: they are held, not earned; utility bills are shown as
   * utilitiesCollected instead), expenses are repair costs paid that month,
   * and occupancy counts booked nights.
   */
  async getSummary(userId: string, year: number, month: number) {
    const window = getMonthWindow(year, month);
    const lastDay = addDays(window.until, -1);
    const seriesFrom = new Date(Date.UTC(year, month - SERIES_MONTHS, 1));
    // Rent for the month exists before "outstanding" is added up.
    await this.charges.ensureChargesForMonth(userId, window.from);

    const [payments, repairs, outstanding, occupancy] = await Promise.all([
      this.prisma.payment.findMany({
        where: {
          userId,
          paidOn: { gte: seriesFrom, lte: lastDay },
          charge: { kind: { not: ChargeKind.DEPOSIT } },
        },
        select: {
          amount: true,
          paidOn: true,
          charge: { select: { kind: true, stayId: true } },
        },
      }),
      this.prisma.maintenanceRequest.findMany({
        where: { userId, costPaidOn: { gte: seriesFrom, lte: lastDay } },
        select: { cost: true, costPaidOn: true },
      }),
      this.sumOutstanding(userId, lastDay),
      this.getOccupancy(userId, window),
    ]);

    const isUtility = (payment: (typeof payments)[number]) =>
      UTILITY_KINDS.has(payment.charge.kind);
    const rentPayments = payments.filter((payment) => !isUtility(payment));
    const months = buildMonthTotals(
      window,
      SERIES_MONTHS,
      rentPayments,
      repairs,
    );
    const { rentalIncome, maintenanceExpenses } = months[months.length - 1];
    return {
      year,
      month,
      rentalIncome,
      // The same income split by who paid it: leases or short stays.
      tenantIncome: sumPaidInMonth(
        rentPayments.filter((payment) => payment.charge.stayId === null),
        window,
      ),
      guestIncome: sumPaidInMonth(
        rentPayments.filter((payment) => payment.charge.stayId !== null),
        window,
      ),
      maintenanceExpenses,
      netIncome: Math.round((rentalIncome - maintenanceExpenses) * 100) / 100,
      outstanding,
      utilitiesCollected: sumPaidInMonth(payments.filter(isUtility), window),
      occupancy,
      months,
    };
  }

  // What is still owed on charges due by the end of the month.
  private async sumOutstanding(userId: string, through: Date) {
    const [row] = await this.prisma.$queryRaw<
      { outstanding: Prisma.Decimal | null }[]
    >`
      SELECT SUM(c."amountDue" - COALESCE(p."paid", 0)) AS "outstanding"
      FROM "charges" c
      LEFT JOIN (
        SELECT "chargeId", SUM("amount") AS "paid"
        FROM "payments"
        GROUP BY "chargeId"
      ) p ON p."chargeId" = c."id"
      WHERE c."userId" = ${userId}
        AND c."dueDate" <= ${through}
        AND COALESCE(p."paid", 0) < c."amountDue"
    `;
    return Number(row?.outstanding ?? 0);
  }

  // Booked nights over the nights the listed units could be booked. Unlisted
  // units are left out unless something was booked on them anyway.
  private async getOccupancy(userId: string, window: IMonthWindow) {
    const units = await this.prisma.unit.findMany({
      where: { userId },
      select: {
        status: true,
        leases: {
          where: { startDate: { lt: window.until } },
          select: {
            startDate: true,
            endDate: true,
            status: true,
            endedOn: true,
          },
        },
        stays: {
          where: {
            checkIn: { lt: window.until },
            checkOut: { gt: window.from },
          },
          select: { checkIn: true, checkOut: true },
        },
      },
    });

    const nightsPerUnit = daysBetween(window.from, window.until);
    let bookedNights = 0;
    let availableNights = 0;
    for (const unit of units) {
      const booked = countBookedNights(unit.leases, unit.stays, window);
      if (unit.status === UnitStatus.UNLISTED && booked === 0) continue;
      bookedNights += booked;
      availableNights += nightsPerUnit;
    }
    return {
      bookedNights,
      availableNights,
      rate: availableNights === 0 ? null : bookedNights / availableNights,
    };
  }
}
