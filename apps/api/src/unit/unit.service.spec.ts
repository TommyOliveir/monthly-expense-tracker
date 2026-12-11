import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { AttachmentService } from '@/attachment/attachment.service';
import { UnitService } from './unit.service';

const USER_ID = 'user-1';

describe('UnitService', () => {
  let service: UnitService;
  const prisma = {
    property: { findFirst: jest.fn() },
    unit: { create: jest.fn(), findFirst: jest.fn(), update: jest.fn() },
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UnitService,
        { provide: PrismaService, useValue: prisma },
        { provide: AttachmentService, useValue: {} },
      ],
    }).compile();

    service = module.get<UnitService>(UnitService);
  });

  it("should not add a unit to another user's property", async () => {
    prisma.property.findFirst.mockResolvedValue(null);

    await expect(
      service.create(USER_ID, 'property-2', { label: '12B' }),
    ).rejects.toThrow(NotFoundException);
    expect(prisma.unit.create).not.toHaveBeenCalled();
  });

  it('should map a duplicate label to 409', async () => {
    prisma.unit.findFirst.mockResolvedValue({ id: 'unit-1' });
    prisma.unit.update.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );

    await expect(
      service.update(USER_ID, 'unit-1', { label: '12A' }),
    ).rejects.toThrow(ConflictException);
  });
});
