import { BadRequestException, ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma, TenantType } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { toCalendarDate } from '@/common/dates/calendar-date';
import { ChargeService } from '@/payment/charge.service';
import { StayService } from './stay.service';
import { CreateStayDto } from './dto/create-stay.dto';

const USER_ID = 'user-1';

const newStay: CreateStayDto = {
  unitId: 'unit-1',
  tenantId: 'tenant-2',
  checkIn: '2027-03-08',
  checkOut: '2027-03-11',
  nightlyRate: 2500,
};

describe('StayService', () => {
  let service: StayService;
  const tx = {
    $queryRaw: jest.fn(),
    lease: { findFirst: jest.fn() },
    stay: { findFirst: jest.fn(), create: jest.fn() },
  };
  const charges = { syncStayCharge: jest.fn() };
  const prisma = {
    unit: { findFirst: jest.fn() },
    tenant: { findFirst: jest.fn() },
    stay: { findFirst: jest.fn() },
    payment: { count: jest.fn() },
    $transaction: jest.fn((run: (client: typeof tx) => unknown) => run(tx)),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma.unit.findFirst.mockResolvedValue({ id: 'unit-1' });
    prisma.tenant.findFirst.mockResolvedValue({
      id: 'tenant-2',
      type: TenantType.GUEST,
    });
    tx.lease.findFirst.mockResolvedValue(null);
    tx.stay.findFirst.mockResolvedValue(null);
    tx.stay.create.mockResolvedValue({
      id: 'stay-1',
      nightlyRate: new Prisma.Decimal('2500.00'),
      cleaningFee: new Prisma.Decimal('0.00'),
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StayService,
        { provide: PrismaService, useValue: prisma },
        { provide: ChargeService, useValue: charges },
      ],
    }).compile();

    service = module.get<StayService>(StayService);
  });

  it('should reject a stay that overlaps a lease', async () => {
    tx.lease.findFirst.mockResolvedValue({
      startDate: toCalendarDate('2027-01-01'),
      endDate: null,
      tenant: { fullName: 'Maria Santos' },
    });

    await expect(service.create(USER_ID, newStay)).rejects.toThrow(
      ConflictException,
    );
    expect(tx.stay.create).not.toHaveBeenCalled();
  });

  it('should treat check-out day as free for the next guest', async () => {
    await service.create(USER_ID, newStay);

    expect(tx.stay.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          checkOut: { gt: toCalendarDate('2027-03-08') },
          checkIn: { lt: toCalendarDate('2027-03-11') },
        }) as unknown,
      }),
    );
  });

  it('should refuse a stay for a tenant', async () => {
    prisma.tenant.findFirst.mockResolvedValue({ type: TenantType.TENANT });

    await expect(service.create(USER_ID, newStay)).rejects.toThrow(
      'Only guests can book a short stay. This person is a tenant: add a lease instead.',
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('should require at least one night', async () => {
    await expect(
      service.create(USER_ID, { ...newStay, checkOut: '2027-03-08' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should return money as numbers', async () => {
    const result = await service.create(USER_ID, newStay);

    expect(result).toMatchObject({ nightlyRate: 2500, cleaningFee: 0 });
  });

  it('should create the stay charge with the stay', async () => {
    await service.create(USER_ID, newStay);

    expect(charges.syncStayCharge).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({ id: 'stay-1' }),
    );
  });

  it('should keep a stay that has payments', async () => {
    prisma.stay.findFirst.mockResolvedValue({ id: 'stay-1' });
    prisma.payment.count.mockResolvedValue(2);

    await expect(service.remove(USER_ID, 'stay-1')).rejects.toThrow(
      ConflictException,
    );
  });
});
