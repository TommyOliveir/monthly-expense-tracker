import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ExpenseModule } from './expense/expense.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { BudgetModule } from './budget/budget.module';
import { CategoryModule } from './category/category.module';
import { PropertyModule } from './property/property.module';
import { UnitModule } from './unit/unit.module';
import { AttachmentModule } from './attachment/attachment.module';
import { TenantModule } from './tenant/tenant.module';
import { BookingModule } from './booking/booking.module';
import { PaymentModule } from './payment/payment.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { UtilityModule } from './utility/utility.module';
import { ConfigModule } from '@nestjs/config';

// Feature controllers and services belong to their own modules, and
// PrismaService comes from the global PrismaModule. Listing them here again
// would create a second Prisma client (an extra database connection on every
// cold start) and register the expense routes twice.
@Module({
  imports: [
    ExpenseModule,
    PrismaModule,
    AuthModule,
    UserModule,
    BudgetModule,
    CategoryModule,
    PropertyModule,
    UnitModule,
    AttachmentModule,
    TenantModule,
    BookingModule,
    PaymentModule,
    MaintenanceModule,
    DashboardModule,
    UtilityModule,
    ConfigModule.forRoot({
      isGlobal: true, // Makes ConfigModule available across all modules without re-importing
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
