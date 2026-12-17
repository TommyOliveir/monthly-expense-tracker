import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '@/prisma/prisma.service';
import { CategoryService } from './category.service';

const USER_ID = 'user-1';

const customCategory = {
  id: 'category-1',
  name: 'Coffee',
  isDefault: false,
  userId: USER_ID,
};

describe('CategoryService', () => {
  let service: CategoryService;
  const prisma = {
    category: {
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    expense: { count: jest.fn() },
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoryService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CategoryService>(CategoryService);
  });

  describe('update', () => {
    it("should update the user's own category", async () => {
      prisma.category.findFirst.mockResolvedValue(customCategory);
      prisma.category.update.mockResolvedValue({
        ...customCategory,
        name: 'Cafe',
      });

      await service.update(USER_ID, 'category-1', { name: 'Cafe' });

      expect(prisma.category.findFirst).toHaveBeenCalledWith({
        where: { id: 'category-1', userId: USER_ID },
      });
      expect(prisma.category.update).toHaveBeenCalledWith({
        where: { id: 'category-1' },
        data: { name: 'Cafe' },
      });
    });

    it("should report another user's category as not found", async () => {
      prisma.category.findFirst.mockResolvedValue(null);

      await expect(
        service.update(USER_ID, 'someone-elses', { name: 'Cafe' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.category.update).not.toHaveBeenCalled();
    });

    it('should refuse to edit a default category', async () => {
      prisma.category.findFirst.mockResolvedValue({
        ...customCategory,
        isDefault: true,
      });

      await expect(
        service.update(USER_ID, 'category-1', { name: 'Cafe' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.category.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it("should delete the user's own unused category", async () => {
      prisma.category.findFirst.mockResolvedValue(customCategory);
      prisma.expense.count.mockResolvedValue(0);
      prisma.category.delete.mockResolvedValue(customCategory);

      await service.remove(USER_ID, 'category-1');

      expect(prisma.category.delete).toHaveBeenCalledWith({
        where: { id: 'category-1' },
      });
    });

    it("should report another user's category as not found", async () => {
      prisma.category.findFirst.mockResolvedValue(null);

      await expect(
        service.remove(USER_ID, 'someone-elses'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.category.delete).not.toHaveBeenCalled();
    });

    it('should refuse to delete a default category', async () => {
      prisma.category.findFirst.mockResolvedValue({
        ...customCategory,
        isDefault: true,
      });

      await expect(
        service.remove(USER_ID, 'category-1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.category.delete).not.toHaveBeenCalled();
    });

    it('should refuse to delete a category that has expenses', async () => {
      prisma.category.findFirst.mockResolvedValue(customCategory);
      prisma.expense.count.mockResolvedValue(2);

      await expect(
        service.remove(USER_ID, 'category-1'),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.category.delete).not.toHaveBeenCalled();
    });
  });
});
