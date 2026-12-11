import { Test, TestingModule } from '@nestjs/testing';
import { ChargeKind, LeaseStatus, Prisma, UnitStatus } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { ChargeService } from '@/payment/charge.service';
import { toCalendarDate } from '@/common/dates/calendar-date';
import { DashboardService } from './dashboard.service';

const USER_ID = 'user-1';

describe('DashboardService', () => {
  let service: DashboardService;
  const prisma = {
    payment: { findMany: jest.fn() },
    maintenanceRequest: { findMany: jest.fn() },
    unit: { findMany: jest.fn() },
    $queryRaw: jest.fn(),
  };
  const charges = { ensureChargesForMonth: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma.payment.findMany.mockResolvedValue([
      {
        amount: new Prisma.Decimal('18000'),
        paidOn: toCalendarDate('2027-03-05'),
        charge: { kind: ChargeKind.RENT, stayId: null },
      },
      {
        amount: new Prisma.Decimal('1740'),
        paidOn: toCalendarDate('2027-03-06'),
        charge: { kind: ChargeKind.ELECTRICITY, stayId: null },
      },
      {
        amount: new Prisma.Decimal('350'),
        paidOn: toCalendarDate('2027-03-06'),
        charge: { kind: ChargeKind.WATER, stayId: null },
      },
      // An earlier month's bill: in the chart, not in this month's total.
      {
        amount: new Prisma.Decimal('900'),
        paidOn: toCalendarDate('2027-02-06'),
        charge: { kind: ChargeKind.WATER, stayId: null },
      },
    ]);
    prisma.maintenanceRequest.findMany.mockResolvedValue([
      {
        cost: new Prisma.Decimal('1500.50'),
        costPaidOn: toCalendarDate('2027-03-09'),
      },
    ]);
    prisma.$queryRaw.mockResolvedValue([
      { outstanding: new Prisma.Decimal('2500') },
    ]);
    prisma.unit.findMany.mockResolvedValue([
      // Leased all month.
      {
        status: UnitStatus.VACANT,
        leases: [
          {
            startDate: toCalendarDate('2027-01-01'),
            endDate: null,
            status: LeaseStatus.ACTIVE,
            endedOn: null,
          },
        ],
        stays: [],
      },
      // Listed but empty.
      { status: UnitStatus.VACANT, leases: [], stays: [] },
      // Unlisted and empty: left out.
      { status: UnitStatus.UNLISTED, leases: [], stays: [] },
    ]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        { provide: PrismaService, useValue: prisma },
        { provide: ChargeService, useValue: charges },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
  });

  it('should create the month charges before adding up what is owed', async () => {
    await service.getSummary(USER_ID, 2027, 3);

    expect(charges.ensureChargesForMonth).toHaveBeenCalledWith(
      USER_ID,
      toCalendarDate('2027-03-01'),
    );
    expect(
      charges.ensureChargesForMonth.mock.invocationCallOrder[0],
    ).toBeLessThan(prisma.$queryRaw.mock.invocationCallOrder[0]);
  });

  it('should leave deposits out of rental income', async () => {
    await service.getSummary(USER_ID, 2027, 3);

    expect(prisma.payment.findMany).toHaveBeenCalledWith({
      where: {
        userId: USER_ID,
        paidOn: {
          gte: toCalendarDate('2026-10-01'),
          lte: toCalendarDate('2027-03-31'),
        },
        charge: { kind: { not: ChargeKind.DEPOSIT } },
      },
      select: {
        amount: true,
        paidOn: true,
        charge: { select: { kind: true, stayId: true } },
      },
    });
  });

  it('should split rental income into tenants and guests', async () => {
    prisma.payment.findMany.mockResolvedValue([
      {
        amount: new Prisma.Decimal('18000'),
        paidOn: toCalendarDate('2027-03-05'),
        charge: { kind: ChargeKind.RENT, stayId: null },
      },
      {
        amount: new Prisma.Decimal('7500'),
        paidOn: toCalendarDate('2027-03-12'),
        charge: { kind: ChargeKind.STAY, stayId: 'stay-1' },
      },
      {
        amount: new Prisma.Decimal('1299'),
        paidOn: toCalendarDate('2027-03-06'),
        charge: { kind: ChargeKind.INTERNET, stayId: null },
      },
    ]);

    const summary = await service.getSummary(USER_ID, 2027, 3);

    expect(summary.rentalIncome).toBe(25500);
    expect(summary.tenantIncome).toBe(18000);
    expect(summary.guestIncome).toBe(7500);
  });

  it('should show utility payments on their own, not as income', async () => {
    const summary = await service.getSummary(USER_ID, 2027, 3);

    expect(summary.rentalIncome).toBe(18000);
    expect(summary.utilitiesCollected).toBe(2090);
    expect(summary.months[4].rentalIncome).toBe(0);
  });

  it('should count internet bills with the utilities, not as income', async () => {
    prisma.payment.findMany.mockResolvedValue([
      {
        amount: new Prisma.Decimal('18000'),
        paidOn: toCalendarDate('2027-03-05'),
        charge: { kind: ChargeKind.RENT, stayId: null },
      },
      {
        amount: new Prisma.Decimal('1299'),
        paidOn: toCalendarDate('2027-03-06'),
        charge: { kind: ChargeKind.INTERNET, stayId: null },
      },
    ]);

    const summary = await service.getSummary(USER_ID, 2027, 3);

    expect(summary.rentalIncome).toBe(18000);
    expect(summary.utilitiesCollected).toBe(1299);
  });

  it('should return the month in numbers', async () => {
    const summary = await service.getSummary(USER_ID, 2027, 3);

    expect(summary).toMatchObject({
      year: 2027,
      month: 3,
      rentalIncome: 18000,
      maintenanceExpenses: 1500.5,
      netIncome: 16499.5,
      outstanding: 2500,
      occupancy: { bookedNights: 31, availableNights: 62, rate: 0.5 },
    });
    expect(summary.months).toHaveLength(6);
    expect(summary.months[0]).toMatchObject({ year: 2026, month: 10 });
  });

  it('should have no occupancy rate without listed units', async () => {
    prisma.unit.findMany.mockResolvedValue([]);
    prisma.$queryRaw.mockResolvedValue([{ outstanding: null }]);

    const summary = await service.getSummary(USER_ID, 2027, 3);

    expect(summary.occupancy).toEqual({
      bookedNights: 0,
      availableNights: 0,
      rate: null,
    });
    expect(summary.outstanding).toBe(0);
  });
});
