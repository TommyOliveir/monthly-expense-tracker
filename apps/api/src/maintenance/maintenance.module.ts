import { Module } from '@nestjs/common';
import { AttachmentModule } from '@/attachment/attachment.module';
import { MaintenancePersonController } from './maintenance-person.controller';
import { MaintenancePersonService } from './maintenance-person.service';
import { MaintenanceRequestController } from './maintenance-request.controller';
import { MaintenanceRequestService } from './maintenance-request.service';

// Repair requests per unit and the people who do them.
@Module({
  imports: [AttachmentModule],
  controllers: [MaintenanceRequestController, MaintenancePersonController],
  providers: [MaintenanceRequestService, MaintenancePersonService],
})
export class MaintenanceModule {}
