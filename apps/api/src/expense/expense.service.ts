import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';

const EXPENSE_NOT_FOUND = 'Expense not found.';

// `year`/`month` are stored alongside `date` for the (userId, year, month) index,
// so they must be derived every time `date` is written.
function getYearMonth(date: Date) {
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

// Prisma returns money as Decimal, which JSON-serializes to a string. The
// API promises numbers (as the budget summary already sends), so every
// expense leaves the service through this mapper.
function toExpenseResponse<T extends { amount: Prisma.Decimal }>(expense: T) {
  return { ...expense, amount: Number(expense.amount) };
}

@Injectable()
export class ExpenseService {
  constructor(private readonly prisma: PrismaService) {}

  // The user's own categories (their default copies included) and the global
  // defaults (userId null) are usable. Another user's rows, their default
  // copies too, are reported as missing.
  private async assertCategoryUsable(userId: string, categoryId: string) {
    const category = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        OR: [{ userId }, { userId: null, isDefault: true }],
      },
      select: { id: true },
    });

    if (!category) {
      throw new NotFoundException('Selected category does not exist.');
    }
  }

  async create(userId: string, dto: CreateExpenseDto) {
    await this.assertCategoryUsable(userId, dto.categoryId);

    const expenseDate = dto.date ? new Date(dto.date) : new Date();

    const expense = await this.prisma.expense.create({
      data: {
        name: dto.name,
        amount: dto.amount,
        method: dto.method ?? 'Card',
        date: expenseDate,
        ...getYearMonth(expenseDate),
        userId,
        categoryId: dto.categoryId,
      },
      include: {
        category: {
          select: { id: true, name: true, color: true },
        },
      },
    });

    return toExpenseResponse(expense);
  }

  async findAllForUser(userId: string, year?: number, month?: number) {
    const expenses = await this.prisma.expense.findMany({
      where: {
        userId,
        ...(year && { year }),
        ...(month && { month }),
      },
      include: {
        category: {
          select: { id: true, name: true },
        },
      },
      orderBy: { date: 'desc' },
    });

    return expenses.map(toExpenseResponse);
  }

  async update(userId: string, id: string, dto: UpdateExpenseDto) {
    // Scoped by userId: another user's expense is reported as missing,
    // so the response doesn't reveal that it exists.
    const expense = await this.prisma.expense.findFirst({
      where: { id, userId },
    });

    if (!expense) {
      throw new NotFoundException(EXPENSE_NOT_FOUND);
    }

    if (dto.categoryId && dto.categoryId !== expense.categoryId) {
      await this.assertCategoryUsable(userId, dto.categoryId);
    }

    const data: Prisma.ExpenseUncheckedUpdateInput = {
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.amount !== undefined && { amount: dto.amount }),
      ...(dto.method !== undefined && { method: dto.method }),
      ...(dto.categoryId !== undefined && { categoryId: dto.categoryId }),
    };

    if (dto.date !== undefined) {
      const expenseDate = new Date(dto.date);
      data.date = expenseDate;
      Object.assign(data, getYearMonth(expenseDate));
    }

    const updated = await this.prisma.expense.update({
      where: { id: expense.id },
      data,
      include: {
        category: {
          select: { id: true, name: true, color: true },
        },
      },
    });

    return toExpenseResponse(updated);
  }

  async remove(userId: string, id: string) {
    const { count } = await this.prisma.expense.deleteMany({
      where: { id, userId },
    });

    if (count === 0) {
      throw new NotFoundException(EXPENSE_NOT_FOUND);
    }

    return { id };
  }
}
