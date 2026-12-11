import { Module } from '@nestjs/common';
import { MeterReadingController } from './meter-reading.controller';
import { MeterReadingService } from './meter-reading.service';

// Sub-meter readings for electricity and water, billed to the unit's lease
// as ELECTRICITY or WATER charges.
@Module({
  controllers: [MeterReadingController],
  providers: [MeterReadingService],
})
export class UtilityModule {}
