import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { GetUser } from '@/auth/decorators/get-user.decorator';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { YearMonthQueryDto } from '@/common/dto/year-month-query.dto';
import { DashboardService } from './dashboard.service';

@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  // GET /dashboard/summary?year=2027&month=3 -> the owner's month at a glance
  @Get('summary')
  getSummary(@GetUser('id') userId: string, @Query() query: YearMonthQueryDto) {
    return this.dashboardService.getSummary(userId, query.year, query.month);
  }
}
