import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MaintenanceTrade } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { MaintenancePersonService } from './maintenance-person.service';

const USER_ID = 'user-1';

const person = {
  id: 'person-1',
  userId: USER_ID,
  name: 'Jun Dela Cruz',
  phone: '09171234567',
  trade: MaintenanceTrade.PLUMBER,
  notes: null,
  isActive: true,
};

describe('MaintenancePersonService', () => {
  let service: MaintenancePersonService;
  const prisma = {
    maintenancePerson: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      delete: jest.fn(),
    },
    maintenanceRequest: { count: jest.fn() },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma.maintenancePerson.findFirst.mockResolvedValue(person);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MaintenancePersonService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<MaintenancePersonService>(MaintenancePersonService);
  });

  it('should return how many open requests each person has', async () => {
    prisma.maintenancePerson.findMany.mockResolvedValue([
      { ...person, _count: { requests: 3 } },
    ]);

    const [result] = await service.findAll(USER_ID);

    expect(result).toMatchObject({ id: 'person-1', openRequestCount: 3 });
    expect(result).not.toHaveProperty('_count');
  });

  it("should return 404 for another user's person", async () => {
    prisma.maintenancePerson.findFirst.mockResolvedValue(null);

    await expect(service.remove(USER_ID, 'person-2')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('should not delete someone with repair history', async () => {
    prisma.maintenanceRequest.count.mockResolvedValue(1);

    await expect(service.remove(USER_ID, 'person-1')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.maintenancePerson.delete).not.toHaveBeenCalled();
  });

  it('should delete someone without repair history', async () => {
    prisma.maintenanceRequest.count.mockResolvedValue(0);

    await expect(service.remove(USER_ID, 'person-1')).resolves.toEqual({
      id: 'person-1',
    });
  });
});
