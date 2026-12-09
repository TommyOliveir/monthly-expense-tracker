import { Module } from '@nestjs/common';
import { AttachmentModule } from '@/attachment/attachment.module';
import { PaymentModule } from '@/payment/payment.module';
import { LeaseController } from './lease.controller';
import { LeaseService } from './lease.service';
import { StayController } from './stay.controller';
import { StayService } from './stay.service';

// Leases (long-term) and stays (short-term) share the unit-overlap rule.
// Saving one also updates its charges (PaymentModule).
@Module({
  imports: [AttachmentModule, PaymentModule],
  controllers: [LeaseController, StayController],
  providers: [LeaseService, StayService],
})
export class BookingModule {}
