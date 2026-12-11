import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ExpenseService } from './expense.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { ListExpensesQueryDto } from './dto/list-expenses-query.dto';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { GetUser } from '@/auth/decorators/get-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('expense')
export class ExpenseController {
  constructor(private readonly expenseService: ExpenseService) {}

  @Get()
  getAllExpenses(
    @GetUser('id') userId: string,
    @Query() query: ListExpensesQueryDto,
  ) {
    return this.expenseService.findAllForUser(userId, query.year, query.month);
  }

  @Post()
  addExpense(
    @GetUser('id') userId: string,
    @Body() createExpenseDto: CreateExpenseDto,
  ) {
    return this.expenseService.create(userId, createExpenseDto);
  }

  // PATCH /expense/:id -> updates an expense owned by the user
  @Patch(':id')
  updateExpense(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() updateExpenseDto: UpdateExpenseDto,
  ) {
    return this.expenseService.update(userId, id, updateExpenseDto);
  }

  // DELETE /expense/:id -> deletes an expense owned by the user
  @Delete(':id')
  deleteExpense(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.expenseService.remove(userId, id);
  }
}
