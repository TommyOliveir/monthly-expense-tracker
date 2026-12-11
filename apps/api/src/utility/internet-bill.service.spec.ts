import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ChargeKind, Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { toCalendarDate } from '@/common/dates/calendar-date';
import {
  InternetBillService,
  describeInternetCharge,
} from './internet-bill.service';
import { SaveInternetBillDto } from './dto/save-internet-bill.dto';

const USER_ID = 'user-1';

const march: SaveInternetBillDto = {
  unitId: 'unit-1',
  year: 2027,
  month: 3,
  billedOn: '2027-03-31',
  amount: 1299,
};

const tenant = { id: 'tenant-1', fullName: 'Maria Santos' };

const lease = {
  id: 'lease-1',
  unitId: 'unit-1',
  dueDay: 5,
  startDate: toCalendarDate('2027-01-01'),
  endDate: null,
  endedOn: null,
  tenant,
};

const decimal = (value: string) => new Prisma.Decimal(value);

describe('describeInternetCharge', () => {
  it('should name the month the bill is for', () => {
    expect(describeInternetCharge(2027, 3)).toBe('Internet for March 2027');
  });
});

describe('InternetBillService', () => {
  let service: InternetBillService;
  const tx = {
    $queryRaw: jest.fn(),
    unit: { findFirst: jest.fn() },
    lease: { findFirst: jest.fn() },
    internetBill: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      upsert: jest.fn(),
      delete: jest.fn(),
    },
    charge: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    payment: { count: jest.fn() },
  };
  const prisma = {
    unit: { findMany: jest.fn() },
    internetBill: { findMany: jest.fn() },
    lease: { findMany: jest.fn() },
    $transaction: jest.fn((run: (client: typeof tx) => unknown) => run(tx)),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: new Date('2027-04-10T02:00:00Z') });
    tx.unit.findFirst.mockResolvedValue({ hasInternet: true });
    tx.internetBill.findUnique.mockResolvedValue(null);
    tx.lease.findFirst.mockResolvedValue(lease);
    tx.charge.create.mockResolvedValue({ id: 'charge-1' });
    prisma.unit.findMany.mockResolvedValue([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InternetBillService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<InternetBillService>(InternetBillService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('save', () => {
    it('should charge the lease the amount, due with the next rent', async () => {
      await service.save(USER_ID, march);

      expect(tx.charge.create).toHaveBeenCalledWith({
        data: {
          kind: ChargeKind.INTERNET,
          description: 'Internet for March 2027',
          amountDue: decimal('1299'),
          dueDate: toCalendarDate('2027-04-05'),
          periodYear: 2027,
          periodMonth: 3,
          userId: USER_ID,
          leaseId: 'lease-1',
        },
        select: { id: true },
      });
      expect(tx.internetBill.upsert).toHaveBeenCalledWith({
        where: {
          unitId_periodYear_periodMonth: {
            unitId: 'unit-1',
            periodYear: 2027,
            periodMonth: 3,
          },
        },
        create: {
          billedOn: toCalendarDate('2027-03-31'),
          amount: decimal('1299'),
          chargeId: 'charge-1',
          userId: USER_ID,
          unitId: 'unit-1',
          periodYear: 2027,
          periodMonth: 3,
        },
        update: {
          billedOn: toCalendarDate('2027-03-31'),
          amount: decimal('1299'),
          chargeId: 'charge-1',
        },
      });
    });

    it('should make the charge due on the date the owner picked', async () => {
      await service.save(USER_ID, { ...march, dueDate: '2027-04-01' });

      expect(tx.charge.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            dueDate: toCalendarDate('2027-04-01'),
          }) as unknown,
        }),
      );
    });

    it('should lock the unit before reading anything', async () => {
      await service.save(USER_ID, march);

      expect(tx.$queryRaw).toHaveBeenCalled();
      expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
        tx.unit.findFirst.mock.invocationCallOrder[0],
      );
    });

    it.each([
      [
        'a due date before the bill date',
        { dueDate: '2027-03-30' },
        "The bill can't be due before the day it's billed.",
      ],
      [
        'a bill date before the month',
        { billedOn: '2027-02-28' },
        "Bill it on or after the first day of the month it's for.",
      ],
      [
        'a bill date in the future',
        { billedOn: '2027-04-11' },
        "The bill date can't be in the future.",
      ],
    ])('should reject %s', async (_case, change, message) => {
      await expect(
        service.save(USER_ID, { ...march, ...change }),
      ).rejects.toThrow(new BadRequestException(message));
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it("should 404 another user's unit", async () => {
      tx.unit.findFirst.mockResolvedValue(null);

      await expect(service.save(USER_ID, march)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should refuse a new bill for a unit without internet', async () => {
      tx.unit.findFirst.mockResolvedValue({ hasInternet: false });

      await expect(service.save(USER_ID, march)).rejects.toThrow(
        "Turn on this unit's internet first.",
      );
      expect(tx.internetBill.upsert).not.toHaveBeenCalled();
    });

    it('should still correct a saved bill after internet is turned off', async () => {
      tx.unit.findFirst.mockResolvedValue({ hasInternet: false });
      tx.internetBill.findUnique.mockResolvedValue({ chargeId: null });

      await service.save(USER_ID, march);

      expect(tx.internetBill.upsert).toHaveBeenCalled();
    });

    it('should keep the bill without a charge when no lease covers the day', async () => {
      tx.lease.findFirst.mockResolvedValue(null);

      await service.save(USER_ID, march);

      expect(tx.charge.create).not.toHaveBeenCalled();
      expect(tx.internetBill.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({ chargeId: null }) as unknown,
        }),
      );
    });

    it('should drop an unpaid charge when the amount becomes 0', async () => {
      tx.internetBill.findUnique.mockResolvedValue({ chargeId: 'charge-1' });
      tx.charge.findUnique.mockResolvedValue({
        id: 'charge-1',
        leaseId: 'lease-1',
        payments: [],
      });

      await service.save(USER_ID, { ...march, amount: 0 });

      expect(tx.charge.delete).toHaveBeenCalledWith({
        where: { id: 'charge-1' },
      });
      expect(tx.charge.create).not.toHaveBeenCalled();
    });

    it('should update the existing charge when the amount changes', async () => {
      tx.internetBill.findUnique.mockResolvedValue({ chargeId: 'charge-1' });
      tx.charge.findUnique.mockResolvedValue({
        id: 'charge-1',
        leaseId: 'lease-1',
        payments: [],
      });

      await service.save(USER_ID, { ...march, amount: 1499 });

      expect(tx.charge.update).toHaveBeenCalledWith({
        where: { id: 'charge-1' },
        data: {
          description: 'Internet for March 2027',
          amountDue: decimal('1499'),
          dueDate: toCalendarDate('2027-04-05'),
        },
      });
    });

    it('should refuse to lower the amount below what is paid', async () => {
      tx.internetBill.findUnique.mockResolvedValue({ chargeId: 'charge-1' });
      tx.charge.findUnique.mockResolvedValue({
        id: 'charge-1',
        leaseId: 'lease-1',
        payments: [{ amount: decimal('1000') }],
      });

      await expect(
        service.save(USER_ID, { ...march, amount: 900 }),
      ).rejects.toThrow(
        'Payments already add up to 1000.00. Delete one first to lower the amount.',
      );
    });

    it('should refuse to move a paid charge to another lease', async () => {
      tx.internetBill.findUnique.mockResolvedValue({ chargeId: 'charge-1' });
      tx.charge.findUnique.mockResolvedValue({
        id: 'charge-1',
        leaseId: 'old-lease',
        payments: [{ amount: decimal('500') }],
      });

      await expect(service.save(USER_ID, march)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('remove', () => {
    it('should delete the bill and its charge', async () => {
      tx.internetBill.findFirst.mockResolvedValue({ chargeId: 'charge-1' });
      tx.payment.count.mockResolvedValue(0);

      await expect(service.remove(USER_ID, 'bill-1')).resolves.toEqual({
        id: 'bill-1',
      });
      expect(tx.internetBill.delete).toHaveBeenCalledWith({
        where: { id: 'bill-1' },
      });
      expect(tx.charge.delete).toHaveBeenCalledWith({
        where: { id: 'charge-1' },
      });
    });

    it('should refuse while the charge has payments', async () => {
      tx.internetBill.findFirst.mockResolvedValue({ chargeId: 'charge-1' });
      tx.payment.count.mockResolvedValue(1);

      await expect(service.remove(USER_ID, 'bill-1')).rejects.toThrow(
        'This internet bill has payments. Delete them first.',
      );
      expect(tx.internetBill.delete).not.toHaveBeenCalled();
    });

    it("should 404 another user's bill", async () => {
      tx.internetBill.findFirst.mockResolvedValue(null);

      await expect(service.remove(USER_ID, 'bill-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findForMonth', () => {
    const unit = {
      id: 'unit-1',
      label: '12B',
      property: { id: 'property-1', name: 'Lafayette' },
    };

    it('should suggest last amount and the lease to charge for an empty month', async () => {
      prisma.unit.findMany.mockResolvedValue([unit]);
      prisma.internetBill.findMany
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ unitId: 'unit-1', amount: decimal('1299') }]);
      prisma.lease.findMany.mockResolvedValue([lease]);

      const month = await service.findForMonth(USER_ID, 2027, 4);

      expect(month).toEqual({
        year: 2027,
        month: 4,
        suggestedBilledOn: toCalendarDate('2027-04-10'),
        rows: [
          {
            unit,
            entry: null,
            suggestedAmount: 1299,
            lease: { id: 'lease-1', dueDay: 5, tenant, lastDay: null },
            bill: null,
          },
        ],
      });
    });

    it("should show the month's bill and its charge status", async () => {
      prisma.unit.findMany.mockResolvedValue([unit]);
      prisma.internetBill.findMany
        .mockResolvedValueOnce([
          {
            id: 'bill-1',
            unitId: 'unit-1',
            billedOn: toCalendarDate('2027-03-31'),
            amount: decimal('1299'),
            charge: {
              id: 'charge-1',
              leaseId: 'lease-1',
              dueDate: toCalendarDate('2027-04-05'),
              amountDue: decimal('1299'),
              payments: [{ amount: decimal('299') }],
            },
          },
        ])
        .mockResolvedValueOnce([]);
      prisma.lease.findMany.mockResolvedValue([lease]);

      const { rows } = await service.findForMonth(USER_ID, 2027, 3);

      expect(rows[0]).toEqual(
        expect.objectContaining({
          entry: {
            id: 'bill-1',
            billedOn: toCalendarDate('2027-03-31'),
            amount: 1299,
          },
          bill: {
            id: 'charge-1',
            dueDate: toCalendarDate('2027-04-05'),
            amountDue: 1299,
            amountPaid: 299,
            balance: 1000,
            status: 'OVERDUE',
          },
        }),
      );
    });

    it('should leave out a unit nobody rents that month', async () => {
      prisma.unit.findMany.mockResolvedValue([unit]);
      prisma.internetBill.findMany.mockResolvedValue([]);
      prisma.lease.findMany.mockResolvedValue([]);

      const { rows } = await service.findForMonth(USER_ID, 2027, 4);

      expect(rows).toEqual([]);
    });

    it('should name a tenant who left during the month and their last day', async () => {
      prisma.unit.findMany.mockResolvedValue([unit]);
      prisma.internetBill.findMany.mockResolvedValue([]);
      prisma.lease.findMany.mockResolvedValue([
        { ...lease, endDate: toCalendarDate('2027-04-03') },
      ]);

      const { rows } = await service.findForMonth(USER_ID, 2027, 4);

      expect(rows).toHaveLength(1);
      expect(rows[0].lease).toEqual({
        id: 'lease-1',
        dueDay: 5,
        tenant,
        lastDay: toCalendarDate('2027-04-03'),
      });
    });

    it('should not name a past tenant on a bill saved after they left', async () => {
      prisma.unit.findMany.mockResolvedValue([unit]);
      prisma.internetBill.findMany
        .mockResolvedValueOnce([
          {
            id: 'bill-1',
            unitId: 'unit-1',
            billedOn: toCalendarDate('2027-04-08'),
            amount: decimal('1299'),
            charge: null,
          },
        ])
        .mockResolvedValueOnce([]);
      prisma.lease.findMany.mockResolvedValue([
        { ...lease, endedOn: toCalendarDate('2027-04-03') },
      ]);

      const { rows } = await service.findForMonth(USER_ID, 2027, 4);

      expect(rows[0].lease).toBeNull();
    });

    it('should keep a saved bill on a unit nobody rents', async () => {
      prisma.unit.findMany.mockResolvedValue([unit]);
      prisma.internetBill.findMany
        .mockResolvedValueOnce([
          {
            id: 'bill-1',
            unitId: 'unit-1',
            billedOn: toCalendarDate('2027-04-01'),
            amount: decimal('1299'),
            charge: null,
          },
        ])
        .mockResolvedValueOnce([]);
      prisma.lease.findMany.mockResolvedValue([]);

      const { rows } = await service.findForMonth(USER_ID, 2027, 4);

      expect(rows).toEqual([
        expect.objectContaining({
          entry: {
            id: 'bill-1',
            billedOn: toCalendarDate('2027-04-01'),
            amount: 1299,
          },
          lease: null,
        }),
      ]);
    });

    it('should return no rows when no unit has internet', async () => {
      await expect(service.findForMonth(USER_ID, 2027, 3)).resolves.toEqual({
        year: 2027,
        month: 3,
        suggestedBilledOn: toCalendarDate('2027-03-31'),
        rows: [],
      });
      expect(prisma.internetBill.findMany).not.toHaveBeenCalled();
    });
  });
});
