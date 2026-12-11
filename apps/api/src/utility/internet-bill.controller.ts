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
import { InternetBillService } from './internet-bill.service';
import { SaveInternetBillDto } from './dto/save-internet-bill.dto';

@UseGuards(JwtAuthGuard)
@Controller('internet-bills')
export class InternetBillController {
  constructor(private readonly internetBillService: InternetBillService) {}

  // GET /internet-bills?year&month -> every unit with internet, for the month
  @Get()
  findForMonth(
    @GetUser('id') userId: string,
    @Query() query: YearMonthQueryDto,
  ) {
    return this.internetBillService.findForMonth(
      userId,
      query.year,
      query.month,
    );
  }

  // POST /internet-bills -> saves (or replaces) the month's bill and charges
  // the lease
  @Post()
  save(@GetUser('id') userId: string, @Body() dto: SaveInternetBillDto) {
    return this.internetBillService.save(userId, dto);
  }

  @Delete(':id')
  remove(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.internetBillService.remove(userId, id);
  }
}
