import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { YearMonthQueryDto } from '@/common/dto/year-month-query.dto';
import { GetUser } from '@/auth/decorators/get-user.decorator';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { ChargeService } from './charge.service';
import { DueChargesQueryDto } from './dto/due-charges-query.dto';
import { CreateChargeDto } from './dto/create-charge.dto';
import { UpdateChargeDto } from './dto/update-charge.dto';

@UseGuards(JwtAuthGuard)
@Controller()
export class ChargeController {
  constructor(private readonly chargeService: ChargeService) {}

  // GET /charges?year=2027&month=3 -> charges due that month
  @Get('charges')
  findForMonth(
    @GetUser('id') userId: string,
    @Query() query: YearMonthQueryDto,
  ) {
    return this.chargeService.findForMonth(userId, query.year, query.month);
  }

  // GET /charges/due?days=7 -> unpaid charges overdue or due within 7 days
  @Get('charges/due')
  findDue(@GetUser('id') userId: string, @Query() query: DueChargesQueryDto) {
    return this.chargeService.findDue(userId, query.days);
  }

  @Get('leases/:leaseId/charges')
  findForLease(
    @GetUser('id') userId: string,
    @Param('leaseId') leaseId: string,
  ) {
    return this.chargeService.findForLease(userId, leaseId);
  }

  @Get('stays/:stayId/charges')
  findForStay(@GetUser('id') userId: string, @Param('stayId') stayId: string) {
    return this.chargeService.findForStay(userId, stayId);
  }

  // POST /charges -> a bill added by hand (electricity, water, dues, …)
  @Post('charges')
  create(@GetUser('id') userId: string, @Body() dto: CreateChargeDto) {
    return this.chargeService.create(userId, dto);
  }

  @Patch('charges/:id')
  update(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateChargeDto,
  ) {
    return this.chargeService.update(userId, id, dto);
  }

  @Delete('charges/:id')
  remove(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.chargeService.remove(userId, id);
  }
}
