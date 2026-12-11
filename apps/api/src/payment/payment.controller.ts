import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { GetUser } from '@/auth/decorators/get-user.decorator';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { PaymentService } from './payment.service';
import { CreatePaymentDto } from './dto/create-payment.dto';

@UseGuards(JwtAuthGuard)
@Controller()
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  // GET /payments/recent -> the last payments received, for the overview
  @Get('payments/recent')
  findRecent(@GetUser('id') userId: string) {
    return this.paymentService.findRecent(userId);
  }

  // POST /charges/:chargeId/payments -> 400 when it is more than the balance
  @Post('charges/:chargeId/payments')
  create(
    @GetUser('id') userId: string,
    @Param('chargeId') chargeId: string,
    @Body() dto: CreatePaymentDto,
  ) {
    return this.paymentService.create(userId, chargeId, dto);
  }

  @Delete('payments/:id')
  remove(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.paymentService.remove(userId, id);
  }
}
