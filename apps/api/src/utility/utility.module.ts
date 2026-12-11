import { Module } from '@nestjs/common';
import { InternetBillController } from './internet-bill.controller';
import { InternetBillService } from './internet-bill.service';
import { MeterReadingController } from './meter-reading.controller';
import { MeterReadingService } from './meter-reading.service';

// Sub-meter readings for electricity and water, and monthly internet bills,
// billed to the unit's lease as ELECTRICITY, WATER or INTERNET charges.
@Module({
  controllers: [MeterReadingController, InternetBillController],
  providers: [MeterReadingService, InternetBillService],
})
export class UtilityModule {}
