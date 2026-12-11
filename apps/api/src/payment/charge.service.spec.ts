import { BadRequestException, ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ChargeKind, LeaseStatus, Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { toCalendarDate } from '@/common/dates/calendar-date';
import { ChargeService } from './charge.service';

const USER_ID = 'user-1';
const today = toCalendarDate('2027-03-10');

const lease = {
  id: 'lease-1',
  userId: USER_ID,
  unitId: 'unit-1',
  tenantId: 'tenant-1',
  startDate: toCalendarDate('2027-01-15'),
  endDate: toCalendarDate('2028-01-14'),
  endedOn: null,
  monthlyRent: new Prisma.Decimal('18000.00'),
  dueDay: 5,
  advanceMonths: 1,
  depositMonths: 2,
  depositAmount: new Prisma.Decimal('36000.00'),
  status: LeaseStatus.ACTIVE,
  notes: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function rentCharge(month: number, payments = 0, amount = '18000.00') {
  return {
    id: `rent-${month}`,
    kind: ChargeKind.RENT,
    periodYear: 2027,
    periodMonth: month,
    dueDate: toCalendarDate(`2027-0${month}-05`),
    amountDue: new Prisma.Decimal(amount),
    _count: { payments },
  };
}

describe('ChargeService', () => {
  let service: ChargeService;
  const tx = {
    charge: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
      createMany: jest.fn(),
      create: jest.fn(),
    },
  };
  const prisma = {
    lease: { findFirst: jest.fn() },
    stay: { findFirst: jest.fn() },
    charge: { findFirst: jest.fn(), create: jest.fn() },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    tx.charge.findMany.mockResolvedValue([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [ChargeService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<ChargeService>(ChargeService);
  });

  describe('syncLeaseCharges', () => {
    it('should create the charges due through this month', async () => {
      await service.syncLeaseCharges(tx as never, lease, today);

      const [{ data }] = tx.charge.createMany.mock.calls[0] as [
        { data: { kind: ChargeKind }[] },
      ];
      expect(data.map((charge) => charge.kind)).toEqual([
        ChargeKind.DEPOSIT,
        ChargeKind.RENT,
        ChargeKind.RENT,
        ChargeKind.RENT,
      ]);
    });

    it('should update unpaid upcoming rent to a new amount but keep the past', async () => {
      tx.charge.findMany.mockResolvedValue([rentCharge(3), rentCharge(4)]);

      await service.syncLeaseCharges(
        tx as never,
        { ...lease, monthlyRent: new Prisma.Decimal('20000.00') },
        today,
      );

      expect(tx.charge.update).toHaveBeenCalledTimes(1);
      expect(tx.charge.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'rent-4' },
          data: expect.objectContaining({
            amountDue: new Prisma.Decimal('20000.00'),
          }) as unknown,
        }),
      );
    });

    it('should remove unpaid rent after a lease ends but keep paid rent', async () => {
      tx.charge.findMany.mockResolvedValue([
        rentCharge(4),
        rentCharge(5, 1),
        rentCharge(6),
      ]);

      await service.syncLeaseCharges(
        tx as never,
        { ...lease, endedOn: toCalendarDate('2027-03-31') },
        today,
      );

      expect(tx.charge.deleteMany).toHaveBeenCalledWith({
        where: { id: { in: ['rent-4', 'rent-6'] } },
      });
    });
  });

  describe('syncStayCharge', () => {
    it('should update the stay charge when the dates change', async () => {
      tx.charge.findFirst.mockResolvedValue({ id: 'charge-1' });

      await service.syncStayCharge(tx as never, {
        id: 'stay-1',
        userId: USER_ID,
        unitId: 'unit-1',
        tenantId: 'tenant-1',
        checkIn: toCalendarDate('2027-04-01'),
        checkOut: toCalendarDate('2027-04-03'),
        nightlyRate: new Prisma.Decimal('2500.00'),
        guests: 2,
        cleaningFee: new Prisma.Decimal('0.00'),
        source: 'DIRECT',
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      expect(tx.charge.update).toHaveBeenCalledWith({
        where: { id: 'charge-1' },
        data: expect.objectContaining({
          periodMonth: 4,
          amountDue: new Prisma.Decimal('5000.00'),
        }) as unknown,
      });
      expect(tx.charge.create).not.toHaveBeenCalled();
    });
  });

  describe('bills added by hand', () => {
    it('should need exactly one lease or stay', async () => {
      await expect(
        service.create(USER_ID, {
          description: 'Electricity, March',
          amount: 1850.5,
          dueDate: '2027-04-05',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should not delete rent', async () => {
      prisma.charge.findFirst.mockResolvedValue({
        id: 'rent-3',
        kind: ChargeKind.RENT,
        payments: [],
      });

      await expect(service.remove(USER_ID, 'rent-3')).rejects.toThrow(
        ConflictException,
      );
    });

    it('should send internet bills back to the Utilities page', async () => {
      prisma.charge.findFirst.mockResolvedValue({
        id: 'internet-3',
        kind: ChargeKind.INTERNET,
        payments: [],
      });

      await expect(service.remove(USER_ID, 'internet-3')).rejects.toThrow(
        'Internet bills follow the month you entered. Change it on the Utilities page instead.',
      );
    });
  });
});
