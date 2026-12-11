import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { TenantType } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from '@/prisma/prisma.service';
import { TenantService } from './tenant.service';
import { CreateTenantDto } from './dto/create-tenant.dto';

const USER_ID = 'user-1';

describe('TenantService', () => {
  let service: TenantService;
  const prisma = {
    tenant: { findFirst: jest.fn(), findMany: jest.fn(), delete: jest.fn() },
    emergencyContact: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    lease: { count: jest.fn() },
    stay: { count: jest.fn() },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [TenantService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<TenantService>(TenantService);
  });

  it('should refuse to delete a tenant with lease or stay history', async () => {
    prisma.tenant.findFirst.mockResolvedValue({ id: 'tenant-1' });
    prisma.lease.count.mockResolvedValue(0);
    prisma.stay.count.mockResolvedValue(2);

    await expect(service.remove(USER_ID, 'tenant-1')).rejects.toThrow(
      ConflictException,
    );
    expect(prisma.tenant.delete).not.toHaveBeenCalled();
  });

  it('should list only the asked type', async () => {
    prisma.tenant.findMany.mockResolvedValue([]);

    await service.findAllForUser(USER_ID, TenantType.GUEST);

    expect(prisma.tenant.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: USER_ID, type: TenantType.GUEST },
      }),
    );
  });

  it('should list everyone without a type', async () => {
    prisma.tenant.findMany.mockResolvedValue([]);

    await service.findAllForUser(USER_ID);

    expect(prisma.tenant.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: USER_ID } }),
    );
  });

  it('should refuse emergency contacts for a guest', async () => {
    prisma.tenant.findFirst.mockResolvedValue({
      id: 'guest-1',
      type: TenantType.GUEST,
    });

    await expect(
      service.addEmergencyContact(USER_ID, 'guest-1', {
        name: 'Ana',
        relationship: 'Mother',
        phone: '0917 123 4567',
      }),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.emergencyContact.create).not.toHaveBeenCalled();
  });

  it("should not edit another user's emergency contact", async () => {
    prisma.emergencyContact.findFirst.mockResolvedValue(null);

    await expect(
      service.updateEmergencyContact(USER_ID, 'contact-9', { phone: '0917' }),
    ).rejects.toThrow(NotFoundException);
    expect(prisma.emergencyContact.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'contact-9', tenant: { userId: USER_ID } },
      }),
    );
  });
});

describe('CreateTenantDto', () => {
  async function errorsFor(body: Record<string, unknown>) {
    const errors = await validate(
      plainToInstance(CreateTenantDto, {
        fullName: 'Maria Santos',
        phone: '0917 123 4567',
        ...body,
      }),
    );
    return errors.map((error) => error.property);
  }

  it('should accept the last 4 characters of an ID', async () => {
    expect(
      await errorsFor({ govIdType: 'PASSPORT', govIdLast4: '567A' }),
    ).toEqual([]);
  });

  it('should reject a full government ID number', async () => {
    expect(await errorsFor({ govIdLast4: '1234-5678-9012' })).toEqual([
      'govIdLast4',
    ]);
  });

  it('should accept Philippine mobile numbers with a country code', async () => {
    expect(await errorsFor({ phone: '+63 917 123 4567' })).toEqual([]);
    expect(await errorsFor({ phone: 'call me' })).toEqual(['phone']);
  });
});
