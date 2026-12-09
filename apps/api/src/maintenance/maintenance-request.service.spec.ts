import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ChargeKind, MaintenanceStatus, Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { AttachmentService } from '@/attachment/attachment.service';
import { toCalendarDate } from '@/common/dates/calendar-date';
import { MaintenanceRequestService } from './maintenance-request.service';

const USER_ID = 'user-1';

const stored = {
  id: 'request-1',
  userId: USER_ID,
  unitId: 'unit-1',
  tenantId: 'tenant-1',
  assigneeId: null as string | null,
  chargeId: null as string | null,
  title: 'Leaking sink',
  status: MaintenanceStatus.OPEN as MaintenanceStatus,
  reportedOn: toCalendarDate('2027-03-08'),
  cost: new Prisma.Decimal('1500.00') as Prisma.Decimal | null,
  costPaidOn: null,
};

describe('MaintenanceRequestService', () => {
  let service: MaintenanceRequestService;
  const tx = {
    charge: { create: jest.fn() },
    maintenanceRequest: { updateMany: jest.fn() },
  };
  const prisma = {
    unit: { findFirst: jest.fn() },
    tenant: { findFirst: jest.fn() },
    maintenancePerson: { findFirst: jest.fn() },
    lease: { findFirst: jest.fn() },
    stay: { findFirst: jest.fn() },
    maintenanceRequest: {
      findFirst: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn((run: (client: typeof tx) => unknown) => run(tx)),
  };
  const attachments = {
    findKeysForMaintenanceRequest: jest.fn(),
    deleteObjects: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: new Date('2027-03-10T02:00:00Z') });
    prisma.unit.findFirst.mockResolvedValue({ id: 'unit-1' });
    prisma.tenant.findFirst.mockResolvedValue({ id: 'tenant-1' });
    prisma.maintenancePerson.findFirst.mockResolvedValue({
      name: 'Jun',
      isActive: true,
    });
    prisma.maintenanceRequest.findFirst.mockResolvedValue({ ...stored });
    prisma.maintenanceRequest.create.mockResolvedValue({ id: 'request-1' });
    prisma.maintenanceRequest.findUniqueOrThrow.mockResolvedValue({
      ...stored,
    });
    prisma.lease.findFirst.mockResolvedValue({ id: 'lease-1' });
    tx.charge.create.mockResolvedValue({ id: 'charge-1' });
    tx.maintenanceRequest.updateMany.mockResolvedValue({ count: 1 });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MaintenanceRequestService,
        { provide: PrismaService, useValue: prisma },
        { provide: AttachmentService, useValue: attachments },
      ],
    }).compile();

    service = module.get<MaintenanceRequestService>(MaintenanceRequestService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('create', () => {
    it("should return 404 for another user's unit", async () => {
      prisma.unit.findFirst.mockResolvedValue(null);

      await expect(
        service.create(USER_ID, { unitId: 'unit-2', title: 'Aircon' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('should default the report date to today in Manila', async () => {
      await service.create(USER_ID, { unitId: 'unit-1', title: 'Aircon' });

      expect(prisma.maintenanceRequest.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          reportedOn: toCalendarDate('2027-03-10'),
          status: MaintenanceStatus.OPEN,
        }) as unknown,
      });
    });

    it('should start as assigned when someone is assigned', async () => {
      await service.create(USER_ID, {
        unitId: 'unit-1',
        title: 'Aircon',
        assigneeId: 'person-1',
      });

      expect(prisma.maintenanceRequest.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: MaintenanceStatus.ASSIGNED,
        }) as unknown,
      });
    });

    it('should not assign an inactive person', async () => {
      prisma.maintenancePerson.findFirst.mockResolvedValue({
        name: 'Jun',
        isActive: false,
      });

      await expect(
        service.create(USER_ID, {
          unitId: 'unit-1',
          title: 'Aircon',
          assigneeId: 'person-1',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should not accept a paid date without a cost', async () => {
      await expect(
        service.create(USER_ID, {
          unitId: 'unit-1',
          title: 'Aircon',
          costPaidOn: '2027-03-09',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('update', () => {
    it('should clear the paid date when the cost is removed', async () => {
      await service.update(USER_ID, 'request-1', { cost: null });

      expect(prisma.maintenanceRequest.update).toHaveBeenCalledWith({
        where: { id: 'request-1' },
        data: expect.objectContaining({
          cost: null,
          costPaidOn: null,
        }) as unknown,
      });
    });

    it('should move the request back to open when the assignee is removed', async () => {
      prisma.maintenanceRequest.findFirst.mockResolvedValue({
        ...stored,
        assigneeId: 'person-1',
        status: MaintenanceStatus.ASSIGNED,
      });

      await service.update(USER_ID, 'request-1', { assigneeId: null });

      expect(prisma.maintenanceRequest.update).toHaveBeenCalledWith({
        where: { id: 'request-1' },
        data: expect.objectContaining({
          status: MaintenanceStatus.OPEN,
        }) as unknown,
      });
    });
  });

  describe('setStatus', () => {
    it('should not mark a request assigned without an assignee', async () => {
      await expect(
        service.setStatus(USER_ID, 'request-1', {
          status: MaintenanceStatus.ASSIGNED,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should record today as the completion date when done', async () => {
      await service.setStatus(USER_ID, 'request-1', {
        status: MaintenanceStatus.DONE,
      });

      expect(prisma.maintenanceRequest.update).toHaveBeenCalledWith({
        where: { id: 'request-1' },
        data: {
          status: MaintenanceStatus.DONE,
          completedOn: toCalendarDate('2027-03-10'),
        },
      });
    });

    it('should not finish a request before it was reported', async () => {
      await expect(
        service.setStatus(USER_ID, 'request-1', {
          status: MaintenanceStatus.DONE,
          completedOn: '2027-03-01',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should clear the completion date when reopened', async () => {
      await service.setStatus(USER_ID, 'request-1', {
        status: MaintenanceStatus.IN_PROGRESS,
      });

      expect(prisma.maintenanceRequest.update).toHaveBeenCalledWith({
        where: { id: 'request-1' },
        data: { status: MaintenanceStatus.IN_PROGRESS, completedOn: null },
      });
    });
  });

  describe('bill', () => {
    const bill = { dueDate: '2027-03-20' };

    it('should bill the cost to the lease the tenant had when they reported it', async () => {
      await service.bill(USER_ID, 'request-1', bill);

      expect(tx.charge.create).toHaveBeenCalledWith({
        data: {
          leaseId: 'lease-1',
          userId: USER_ID,
          kind: ChargeKind.OTHER,
          description: 'Repair: Leaking sink',
          amountDue: stored.cost,
          dueDate: toCalendarDate('2027-03-20'),
        },
      });
      expect(tx.maintenanceRequest.updateMany).toHaveBeenCalledWith({
        where: { id: 'request-1', chargeId: null },
        data: { chargeId: 'charge-1' },
      });
    });

    it('should bill a stay when there is no lease', async () => {
      prisma.lease.findFirst.mockResolvedValue(null);
      prisma.stay.findFirst.mockResolvedValue({ id: 'stay-1' });

      await service.bill(USER_ID, 'request-1', { ...bill, amount: 500 });

      expect(tx.charge.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          stayId: 'stay-1',
          amountDue: 500,
        }) as unknown,
      });
    });

    it('should not bill a repair twice', async () => {
      prisma.maintenanceRequest.findFirst.mockResolvedValue({
        ...stored,
        chargeId: 'charge-0',
      });

      await expect(
        service.bill(USER_ID, 'request-1', bill),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(tx.charge.create).not.toHaveBeenCalled();
    });

    it('should roll back when another bill was linked first', async () => {
      tx.maintenanceRequest.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.bill(USER_ID, 'request-1', bill),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('should need the tenant who reported it', async () => {
      prisma.maintenanceRequest.findFirst.mockResolvedValue({
        ...stored,
        tenantId: null,
      });

      await expect(
        service.bill(USER_ID, 'request-1', bill),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should need an amount when the repair has no cost', async () => {
      prisma.maintenanceRequest.findFirst.mockResolvedValue({
        ...stored,
        cost: null,
      });

      await expect(
        service.bill(USER_ID, 'request-1', bill),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should refuse when the tenant had no booking on the unit then', async () => {
      prisma.lease.findFirst.mockResolvedValue(null);
      prisma.stay.findFirst.mockResolvedValue(null);

      await expect(
        service.bill(USER_ID, 'request-1', bill),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  it('should delete the photos from storage after the row', async () => {
    attachments.findKeysForMaintenanceRequest.mockResolvedValue(['key-1']);

    await service.remove(USER_ID, 'request-1');

    expect(prisma.maintenanceRequest.delete).toHaveBeenCalledWith({
      where: { id: 'request-1' },
    });
    expect(attachments.deleteObjects).toHaveBeenCalledWith(['key-1']);
    expect(
      prisma.maintenanceRequest.delete.mock.invocationCallOrder[0],
    ).toBeLessThan(attachments.deleteObjects.mock.invocationCallOrder[0]);
  });
});
