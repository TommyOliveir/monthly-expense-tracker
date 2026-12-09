import { Module } from '@nestjs/common';
import { AttachmentModule } from '@/attachment/attachment.module';
import { UnitController } from './unit.controller';
import { UnitService } from './unit.service';

@Module({
  imports: [AttachmentModule],
  controllers: [UnitController],
  providers: [UnitService],
})
export class UnitModule {}
