import { Module } from '@nestjs/common';
import { AttachmentModule } from '@/attachment/attachment.module';
import { PropertyController } from './property.controller';
import { PropertyService } from './property.service';

@Module({
  imports: [AttachmentModule],
  controllers: [PropertyController],
  providers: [PropertyService],
})
export class PropertyModule {}
