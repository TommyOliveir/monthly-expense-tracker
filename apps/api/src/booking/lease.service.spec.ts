import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { LeaseStatus, Prisma, TenantType } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { AttachmentService } from '@/attachment/attachment.service';
import { toCalendarDate } from '@/common/dates/calendar-date';
import { ChargeService } from '@/payment/charge.service';
import { LeaseService } from './lease.service';
import { CreateLeaseDto } from './dto/create-lease.dto';

const USER_ID = 'user-1';

const newLease: CreateLeaseDto = {
  unitId: 'unit-1',
  tenantId: 'tenant-1',
  startDate: '2027-01-01',
  endDate: '2027-12-31',
  monthlyRent: 18000,
  dueDay: 5,
};

const savedLease = {
  id: 'lease-1',
  userId: USER_ID,
  unitId: 'unit-1',
  tenantId: 'tenant-1',
  startDate: toCalendarDate('2027-01-01'),
  endDate: toCalendarDate('2027-12-31'),
  monthlyRent: new Prisma.Decimal('18000.00'),
  depositAmount: new Prisma.Decimal('36000.00'),
  status: LeaseStatus.ACTIVE,
  endedOn: null,
};

describe('LeaseService', () => {
  let service: LeaseService;
  const tx = {
    $queryRaw: jest.fn(),
    lease: { findFirst: jest.fn(), create: jest.fn(), update: jest.fn() },
    stay: { findFirst: jest.fn() },
  };
  const charges = { syncLeaseCharges: jest.fn() };
  const prisma = {
    unit: { findFirst: jest.fn() },
    tenant: { findFirst: jest.fn() },
    lease: { findFirst: jest.fn() },
    payment: { count: jest.fn() },
    $transaction: jest.fn((run: (client: typeof tx) => unknown) => run(tx)),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma.unit.findFirst.mockResolvedValue({ id: 'unit-1' });
    prisma.tenant.findFirst.mockResolvedValue({
      id: 'tenant-1',
      type: TenantType.TENANT,
    });
    tx.lease.findFirst.mockResolvedValue(null);
    tx.stay.findFirst.mockResolvedValue(null);
    tx.lease.create.mockResolvedValue(savedLease);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LeaseService,
        { provide: PrismaService, useValue: prisma },
        { provide: AttachmentService, useValue: {} },
        { provide: ChargeService, useValue: charges },
      ],
    }).compile();

    service = module.get<LeaseService>(LeaseService);
  });

  describe('create', () => {
    it('should default the deposit to two months of rent', async () => {
      const result = await service.create(USER_ID, newLease);

      expect(tx.lease.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          depositMonths: 2,
          depositAmount: 36000,
          startDate: toCalendarDate('2027-01-01'),
          userId: USER_ID,
        }) as unknown,
      });
      expect(result.monthlyRent).toBe(18000);
    });

    it('should lock the unit before checking for overlaps', async () => {
      await service.create(USER_ID, newLease);

      expect(tx.$queryRaw).toHaveBeenCalled();
      expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
        tx.lease.findFirst.mock.invocationCallOrder[0],
      );
    });

    it('should reject a lease that overlaps another lease on the unit', async () => {
      tx.lease.findFirst.mockResolvedValue({
        startDate: toCalendarDate('2026-06-01'),
        endDate: toCalendarDate('2027-05-31'),
        tenant: { fullName: 'Maria Santos' },
      });

      await expect(service.create(USER_ID, newLease)).rejects.toThrow(
        'The unit is leased to Maria Santos from 2026-06-01 to 2027-05-31.',
      );
      expect(tx.lease.create).not.toHaveBeenCalled();
    });

    it('should check the stay window up to the day after the lease ends', async () => {
      await service.create(USER_ID, newLease);

      expect(tx.stay.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            checkOut: { gt: toCalendarDate('2027-01-01') },
            checkIn: { lt: toCalendarDate('2028-01-01') },
          }) as unknown,
        }),
      );
    });

    it("should return 404 for another user's tenant", async () => {
      prisma.tenant.findFirst.mockResolvedValue(null);

      await expect(service.create(USER_ID, newLease)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should refuse a lease for a guest', async () => {
      prisma.tenant.findFirst.mockResolvedValue({ type: TenantType.GUEST });

      await expect(service.create(USER_ID, newLease)).rejects.toThrow(
        'Only tenants can have a lease. This person is a guest: book a short stay instead.',
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('should reject an end date before the start', async () => {
      await expect(
        service.create(USER_ID, { ...newLease, endDate: '2026-12-31' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('end', () => {
    beforeEach(() => {
      prisma.lease.findFirst.mockResolvedValue(savedLease);
      tx.lease.update.mockImplementation(
        ({ data }: { data: Record<string, unknown> }) =>
          Promise.resolve({ ...savedLease, ...data }),
      );
    });

    it('should mark a lease ended early as terminated', async () => {
      const result = await service.end(USER_ID, 'lease-1', {
        endedOn: '2027-06-30',
      });

      expect(result.status).toBe(LeaseStatus.TERMINATED);
      expect(result.endedOn).toEqual(toCalendarDate('2027-06-30'));
    });

    it('should drop the rent after the last day in the same transaction', async () => {
      await service.end(USER_ID, 'lease-1', { endedOn: '2027-06-30' });

      expect(charges.syncLeaseCharges).toHaveBeenCalledWith(
        tx,
        expect.objectContaining({ endedOn: toCalendarDate('2027-06-30') }),
        expect.any(Date),
      );
    });

    it('should mark a lease that ran its term as ended', async () => {
      const result = await service.end(USER_ID, 'lease-1', {
        endedOn: '2027-12-31',
      });

      expect(result.status).toBe(LeaseStatus.ENDED);
    });

    it('should not end a lease twice', async () => {
      prisma.lease.findFirst.mockResolvedValue({
        ...savedLease,
        status: LeaseStatus.ENDED,
      });

      await expect(
        service.end(USER_ID, 'lease-1', { endedOn: '2027-06-30' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('should keep a lease that has payments', async () => {
      prisma.lease.findFirst.mockResolvedValue(savedLease);
      prisma.payment.count.mockResolvedValue(1);

      await expect(service.remove(USER_ID, 'lease-1')).rejects.toThrow(
        ConflictException,
      );
    });
  });
});
