import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ChargeKind, MeterUtility, Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { toCalendarDate } from '@/common/dates/calendar-date';
import { MeterReadingService } from './meter-reading.service';
import { SaveMeterReadingDto } from './dto/save-meter-reading.dto';

const USER_ID = 'user-1';

const march: SaveMeterReadingDto = {
  unitId: 'unit-1',
  utility: MeterUtility.ELECTRICITY,
  year: 2027,
  month: 3,
  readOn: '2027-03-31',
  previousReading: 1000,
  currentReading: 1120,
  rate: 14.5,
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

describe('MeterReadingService', () => {
  let service: MeterReadingService;
  const tx = {
    $queryRaw: jest.fn(),
    unit: { findFirst: jest.fn() },
    lease: { findFirst: jest.fn() },
    meterReading: {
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
    meterReading: { findMany: jest.fn() },
    lease: { findMany: jest.fn() },
    $transaction: jest.fn((run: (client: typeof tx) => unknown) => run(tx)),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: new Date('2027-04-10T02:00:00Z') });
    tx.unit.findFirst.mockResolvedValue({
      hasElectricMeter: true,
      hasWaterMeter: false,
    });
    tx.meterReading.findUnique.mockResolvedValue(null);
    tx.lease.findFirst.mockResolvedValue(lease);
    tx.charge.create.mockResolvedValue({ id: 'charge-1' });
    prisma.unit.findMany.mockResolvedValue([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MeterReadingService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<MeterReadingService>(MeterReadingService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('save', () => {
    it('should bill the lease usage times the rate, due with the next rent', async () => {
      await service.save(USER_ID, march);

      expect(tx.charge.create).toHaveBeenCalledWith({
        data: {
          kind: ChargeKind.ELECTRICITY,
          description: 'Electricity: 1,000 → 1,120 kWh (120 × ₱14.50)',
          amountDue: decimal('1740'),
          dueDate: toCalendarDate('2027-04-05'),
          periodYear: 2027,
          periodMonth: 3,
          userId: USER_ID,
          leaseId: 'lease-1',
        },
        select: { id: true },
      });
      expect(tx.meterReading.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({
            chargeId: 'charge-1',
            unitId: 'unit-1',
            periodMonth: 3,
          }) as unknown,
        }),
      );
    });

    it('should make the bill due on the date the owner picked', async () => {
      await service.save(USER_ID, { ...march, dueDate: '2027-04-01' });

      expect(tx.charge.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            dueDate: toCalendarDate('2027-04-01'),
          }) as unknown,
        }),
      );
    });

    it('should reject a due date before the reading', async () => {
      await expect(
        service.save(USER_ID, { ...march, dueDate: '2027-03-30' }),
      ).rejects.toThrow("The bill can't be due before the meter was read.");
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('should lock the unit before reading anything', async () => {
      await service.save(USER_ID, march);

      expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
        tx.unit.findFirst.mock.invocationCallOrder[0],
      );
    });

    it('should keep the reading without a bill when no lease covers the day', async () => {
      tx.lease.findFirst.mockResolvedValue({
        ...lease,
        endDate: toCalendarDate('2027-03-15'),
      });

      await service.save(USER_ID, march);

      expect(tx.charge.create).not.toHaveBeenCalled();
      expect(tx.meterReading.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          create: expect.objectContaining({ chargeId: null }) as unknown,
        }),
      );
    });

    it('should not bill a month without usage', async () => {
      await service.save(USER_ID, { ...march, currentReading: 1000 });

      expect(tx.charge.create).not.toHaveBeenCalled();
    });

    it('should update the bill when the reading changes', async () => {
      tx.meterReading.findUnique.mockResolvedValue({ chargeId: 'charge-1' });
      tx.charge.findUnique.mockResolvedValue({
        id: 'charge-1',
        leaseId: 'lease-1',
        payments: [{ amount: decimal('500') }],
      });

      await service.save(USER_ID, { ...march, currentReading: 1100 });

      expect(tx.charge.update).toHaveBeenCalledWith({
        where: { id: 'charge-1' },
        data: expect.objectContaining({
          amountDue: decimal('1450'),
        }) as unknown,
      });
      expect(tx.charge.create).not.toHaveBeenCalled();
    });

    it('should refuse to lower the bill below what is paid', async () => {
      tx.meterReading.findUnique.mockResolvedValue({ chargeId: 'charge-1' });
      tx.charge.findUnique.mockResolvedValue({
        id: 'charge-1',
        leaseId: 'lease-1',
        payments: [{ amount: decimal('2000') }],
      });

      await expect(service.save(USER_ID, march)).rejects.toThrow(
        'Payments already add up to 2000.00.',
      );
      expect(tx.meterReading.upsert).not.toHaveBeenCalled();
    });

    it('should refuse to move a bill with payments to another lease', async () => {
      tx.meterReading.findUnique.mockResolvedValue({ chargeId: 'charge-1' });
      tx.charge.findUnique.mockResolvedValue({
        id: 'charge-1',
        leaseId: 'lease-0',
        payments: [{ amount: decimal('100') }],
      });

      await expect(service.save(USER_ID, march)).rejects.toThrow(
        ConflictException,
      );
      expect(tx.charge.delete).not.toHaveBeenCalled();
    });

    it('should move an unpaid bill to the lease that covers the new day', async () => {
      tx.meterReading.findUnique.mockResolvedValue({ chargeId: 'charge-0' });
      tx.charge.findUnique.mockResolvedValue({
        id: 'charge-0',
        leaseId: 'lease-0',
        payments: [],
      });

      await service.save(USER_ID, march);

      expect(tx.charge.delete).toHaveBeenCalledWith({
        where: { id: 'charge-0' },
      });
      expect(tx.charge.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ leaseId: 'lease-1' }) as unknown,
        }),
      );
    });

    it('should need the meter turned on for a new reading', async () => {
      await expect(
        service.save(USER_ID, { ...march, utility: MeterUtility.WATER }),
      ).rejects.toThrow("Turn on this unit's water meter first.");
    });

    it("should return 404 for another user's unit", async () => {
      tx.unit.findFirst.mockResolvedValue(null);

      await expect(service.save(USER_ID, march)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should reject a reading lower than the previous one', async () => {
      await expect(
        service.save(USER_ID, { ...march, currentReading: 999 }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('should reject a reading in the future or before the month', async () => {
      await expect(
        service.save(USER_ID, { ...march, readOn: '2027-04-11' }),
      ).rejects.toThrow("A reading can't be in the future.");
      await expect(
        service.save(USER_ID, { ...march, readOn: '2027-02-28' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('remove', () => {
    it('should delete the reading and its unpaid bill', async () => {
      tx.meterReading.findFirst.mockResolvedValue({ chargeId: 'charge-1' });
      tx.payment.count.mockResolvedValue(0);

      await expect(service.remove(USER_ID, 'reading-1')).resolves.toEqual({
        id: 'reading-1',
      });
      expect(tx.meterReading.delete).toHaveBeenCalledWith({
        where: { id: 'reading-1' },
      });
      expect(tx.charge.delete).toHaveBeenCalledWith({
        where: { id: 'charge-1' },
      });
    });

    it('should keep a reading whose bill has payments', async () => {
      tx.meterReading.findFirst.mockResolvedValue({ chargeId: 'charge-1' });
      tx.payment.count.mockResolvedValue(1);

      await expect(service.remove(USER_ID, 'reading-1')).rejects.toThrow(
        ConflictException,
      );
      expect(tx.meterReading.delete).not.toHaveBeenCalled();
    });
  });

  describe('findForMonth', () => {
    const unit = (id: string, label: string) => ({
      id,
      label,
      hasElectricMeter: true,
      hasWaterMeter: false,
      property: { id: 'property-1', name: 'Jaro Boarding House' },
    });

    beforeEach(() => {
      prisma.unit.findMany.mockResolvedValue([
        unit('unit-1', 'Room 1'),
        unit('unit-2', 'Room 2'),
      ]);
      prisma.lease.findMany.mockResolvedValue([lease]);
      prisma.meterReading.findMany.mockImplementation(
        ({ where }: { where: { periodMonth?: number } }) =>
          // This month's readings, then the earlier ones.
          Promise.resolve(
            where.periodMonth === 4
              ? []
              : [
                  {
                    unitId: 'unit-1',
                    utility: MeterUtility.ELECTRICITY,
                    currentReading: decimal('1120'),
                    rate: decimal('14.5'),
                  },
                ],
          ),
      );
    });

    it('should suggest last month and name the lease to bill', async () => {
      const result = await service.findForMonth(USER_ID, 2027, 4);

      expect(result.suggestedReadOn).toEqual(toCalendarDate('2027-04-10'));
      expect(result.rows[0]).toEqual({
        unit: {
          id: 'unit-1',
          label: 'Room 1',
          property: { id: 'property-1', name: 'Jaro Boarding House' },
        },
        utility: MeterUtility.ELECTRICITY,
        reading: null,
        suggestedPrevious: 1120,
        suggestedRate: 14.5,
        lease: { id: 'lease-1', dueDay: 5, tenant, lastDay: null },
        bill: null,
      });
    });

    it("should suggest the property's last rate for a unit without readings", async () => {
      prisma.lease.findMany.mockResolvedValue([
        lease,
        { ...lease, id: 'lease-2', unitId: 'unit-2' },
      ]);

      const result = await service.findForMonth(USER_ID, 2027, 4);

      expect(result.rows[1]).toMatchObject({
        unit: { id: 'unit-2' },
        suggestedPrevious: null,
        suggestedRate: 14.5,
        lease: { id: 'lease-2' },
      });
    });

    it('should leave out a meter on a unit nobody rents that month', async () => {
      const result = await service.findForMonth(USER_ID, 2027, 4);

      expect(result.rows.map((row) => row.unit.id)).toEqual(['unit-1']);
    });

    it('should leave out a unit whose only lease starts after the month', async () => {
      prisma.lease.findMany.mockResolvedValue([
        { ...lease, startDate: toCalendarDate('2027-05-01') },
      ]);

      const result = await service.findForMonth(USER_ID, 2027, 4);

      expect(result.rows).toEqual([]);
    });

    it('should name a tenant who left during the month and their last day', async () => {
      prisma.lease.findMany.mockResolvedValue([
        { ...lease, endedOn: toCalendarDate('2027-04-03') },
      ]);

      const result = await service.findForMonth(USER_ID, 2027, 4);

      expect(result.rows).toHaveLength(1);
      expect(result.rows[0].lease).toEqual({
        id: 'lease-1',
        dueDay: 5,
        tenant,
        lastDay: toCalendarDate('2027-04-03'),
      });
    });

    it('should keep a saved reading on a unit nobody rents', async () => {
      prisma.lease.findMany.mockResolvedValue([]);
      prisma.meterReading.findMany.mockImplementation(
        ({ where }: { where: { periodMonth?: number } }) =>
          Promise.resolve(
            where.periodMonth === 4
              ? [
                  {
                    id: 'reading-1',
                    unitId: 'unit-2',
                    utility: MeterUtility.ELECTRICITY,
                    readOn: toCalendarDate('2027-04-01'),
                    previousReading: decimal('1000'),
                    currentReading: decimal('1120'),
                    rate: decimal('14.5'),
                    charge: null,
                  },
                ]
              : [],
          ),
      );

      const result = await service.findForMonth(USER_ID, 2027, 4);

      expect(result.rows).toHaveLength(1);
      expect(result.rows[0]).toMatchObject({
        unit: { id: 'unit-2' },
        reading: { id: 'reading-1' },
        lease: null,
      });
    });
  });
});
