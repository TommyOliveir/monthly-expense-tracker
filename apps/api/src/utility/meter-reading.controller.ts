import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { GetUser } from '@/auth/decorators/get-user.decorator';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { YearMonthQueryDto } from '@/common/dto/year-month-query.dto';
import { MeterReadingService } from './meter-reading.service';
import { SaveMeterReadingDto } from './dto/save-meter-reading.dto';

@UseGuards(JwtAuthGuard)
@Controller('meter-readings')
export class MeterReadingController {
  constructor(private readonly meterReadingService: MeterReadingService) {}

  // GET /meter-readings?year&month -> every metered unit's row for the month
  @Get()
  findForMonth(
    @GetUser('id') userId: string,
    @Query() query: YearMonthQueryDto,
  ) {
    return this.meterReadingService.findForMonth(
      userId,
      query.year,
      query.month,
    );
  }

  // POST /meter-readings -> saves (or replaces) the month's reading and
  // bills the lease
  @Post()
  save(@GetUser('id') userId: string, @Body() dto: SaveMeterReadingDto) {
    return this.meterReadingService.save(userId, dto);
  }

  @Delete(':id')
  remove(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.meterReadingService.remove(userId, id);
  }
}
