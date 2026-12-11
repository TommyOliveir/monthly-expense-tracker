import { Module } from '@nestjs/common';
import { AttachmentModule } from '@/attachment/attachment.module';
import { ChargeController } from './charge.controller';
import { ChargeService } from './charge.service';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';

// What tenants owe (charges) and what they paid. BookingModule uses
// ChargeService to keep charges in line with leases and stays.
@Module({
  imports: [AttachmentModule],
  controllers: [ChargeController, PaymentController],
  providers: [ChargeService, PaymentService],
  exports: [ChargeService],
})
export class PaymentModule {}
