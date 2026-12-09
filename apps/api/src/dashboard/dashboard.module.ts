import { Module } from '@nestjs/common';
import { PaymentModule } from '@/payment/payment.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

// The owner's monthly overview across rentals, payments and repairs.
@Module({
  imports: [PaymentModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
