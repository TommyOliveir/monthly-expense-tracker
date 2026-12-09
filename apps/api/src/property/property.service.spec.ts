import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { AttachmentService } from '@/attachment/attachment.service';
import { PropertyService } from './property.service';

const USER_ID = 'user-1';

const unit = {
  id: 'unit-1',
  label: '12B',
  areaSqm: new Prisma.Decimal('28.50'),
  defaultMonthlyRent: new Prisma.Decimal('18000.00'),
  defaultNightlyRate: null,
  status: 'VACANT',
  leases: [],
  stays: [],
  _count: { maintenanceRequests: 0 },
};

const property = {
  id: 'property-1',
  userId: USER_ID,
  name: 'Smdc Style Residences',
  addressLine: 'Megaworld Blvd',
  units: [unit],
};

describe('PropertyService', () => {
  let service: PropertyService;
  const callOrder: string[] = [];
  const prisma = {
    property: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    lease: { count: jest.fn() },
    stay: { count: jest.fn() },
  };
  const attachments = {
    findKeysForProperty: jest.fn(),
    deleteObjects: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    callOrder.length = 0;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertyService,
        { provide: PrismaService, useValue: prisma },
        { provide: AttachmentService, useValue: attachments },
      ],
    }).compile();

    service = module.get<PropertyService>(PropertyService);
  });

  it("should return 404 for another user's property", async () => {
    prisma.property.findFirst.mockResolvedValue(null);

    await expect(service.findOne(USER_ID, 'property-2')).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.property.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'property-2', userId: USER_ID } }),
    );
  });

  it('should map a duplicate name to 409', async () => {
    prisma.property.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );

    await expect(
      service.create(USER_ID, {
        name: property.name,
        addressLine: property.addressLine,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should return unit money and area as numbers', async () => {
    prisma.property.findFirst.mockResolvedValue(property);

    const result = await service.findOne(USER_ID, 'property-1');

    expect(result.units[0]).toMatchObject({
      areaSqm: 28.5,
      defaultMonthlyRent: 18000,
      defaultNightlyRate: null,
    });
  });

  it('should refuse to delete a property with lease or stay history', async () => {
    prisma.property.findFirst.mockResolvedValue({ id: 'property-1' });
    prisma.lease.count.mockResolvedValue(1);
    prisma.stay.count.mockResolvedValue(0);

    await expect(service.remove(USER_ID, 'property-1')).rejects.toThrow(
      ConflictException,
    );
    expect(prisma.property.delete).not.toHaveBeenCalled();
  });

  it('should delete the files in R2 after the property rows', async () => {
    prisma.property.findFirst.mockResolvedValue({ id: 'property-1' });
    prisma.lease.count.mockResolvedValue(0);
    prisma.stay.count.mockResolvedValue(0);
    attachments.findKeysForProperty.mockResolvedValue(['users/user-1/a']);
    prisma.property.delete.mockImplementation(() => {
      callOrder.push('delete-row');
      return Promise.resolve(property);
    });
    attachments.deleteObjects.mockImplementation(() => {
      callOrder.push('delete-files');
      return Promise.resolve();
    });

    await expect(service.remove(USER_ID, 'property-1')).resolves.toEqual({
      id: 'property-1',
    });
    expect(attachments.deleteObjects).toHaveBeenCalledWith(['users/user-1/a']);
    expect(callOrder).toEqual(['delete-row', 'delete-files']);
  });
});
