import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { AttachmentService } from '@/attachment/attachment.service';
import { getManilaToday, toCalendarDate } from '@/common/dates/calendar-date';
import {
  CHARGE_INCLUDE,
  toChargeBooking,
  toPaymentResponse,
} from './charge-response';
import { CreatePaymentDto } from './dto/create-payment.dto';

// How many the Payments overview lists.
const RECENT_PAYMENTS = 10;

const PESO = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});

@Injectable()
export class PaymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachments: AttachmentService,
  ) {}

  // The latest payments received, newest first, with what each one paid for
  // and who paid it.
  async findRecent(userId: string) {
    const payments = await this.prisma.payment.findMany({
      where: { userId },
      orderBy: [{ paidOn: 'desc' }, { createdAt: 'desc' }],
      take: RECENT_PAYMENTS,
      include: {
        charge: {
          select: {
            id: true,
            kind: true,
            description: true,
            periodYear: true,
            periodMonth: true,
            lease: CHARGE_INCLUDE.lease,
            stay: CHARGE_INCLUDE.stay,
          },
        },
      },
    });
    return payments.map(({ charge, ...payment }) => ({
      ...toPaymentResponse(payment),
      charge: {
        id: charge.id,
        kind: charge.kind,
        description: charge.description,
        periodYear: charge.periodYear,
        periodMonth: charge.periodMonth,
        booking: toChargeBooking(charge),
      },
    }));
  }

  async create(userId: string, chargeId: string, dto: CreatePaymentDto) {
    const paidOn = toCalendarDate(dto.paidOn);
    if (paidOn > getManilaToday()) {
      throw new BadRequestException("The payment date can't be in the future.");
    }

    const payment = await this.prisma.$transaction(async (tx) => {
      // Locked, so two payments recorded at once can't overpay the charge.
      await tx.$queryRaw`SELECT 1 FROM "charges" WHERE "id" = ${chargeId} FOR UPDATE`;
      const charge = await tx.charge.findFirst({
        where: { id: chargeId, userId },
        select: { amountDue: true },
      });
      if (!charge) {
        throw new NotFoundException('Charge not found.');
      }
      const paid = await tx.payment.aggregate({
        where: { chargeId },
        _sum: { amount: true },
      });
      const balance = charge.amountDue.minus(paid._sum.amount ?? 0);
      if (balance.lte(0)) {
        throw new BadRequestException('This charge is already paid.');
      }
      if (new Prisma.Decimal(dto.amount).gt(balance)) {
        throw new BadRequestException(
          `That's more than the ${PESO.format(balance.toNumber())} balance.`,
        );
      }
      return tx.payment.create({
        data: { ...dto, paidOn, userId, chargeId },
      });
    });
    return toPaymentResponse(payment);
  }

  // Receipts go with it: rows by cascade, then their files in R2.
  async remove(userId: string, id: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found.');
    }
    const keys = await this.attachments.findKeysForPayment(id);
    await this.prisma.payment.delete({ where: { id } });
    await this.attachments.deleteObjects(keys);
    return { id };
  }
}
