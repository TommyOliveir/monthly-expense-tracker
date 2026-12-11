import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TenantType } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { toCalendarDate } from '@/common/dates/calendar-date';
import { ChargeService } from '@/payment/charge.service';
import { assertUnitIsFree } from './booking-conflict';
import { assertUnitAndTenantOwned } from './booking-ownership';
import { toStayResponse } from './booking-response';
import { CreateStayDto } from './dto/create-stay.dto';
import { UpdateStayDto } from './dto/update-stay.dto';

function assertAtLeastOneNight(checkIn: Date, checkOut: Date) {
  if (checkOut <= checkIn) {
    throw new BadRequestException('Check-out must be after check-in.');
  }
}

@Injectable()
export class StayService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly charges: ChargeService,
  ) {}

  private async findOwned(userId: string, id: string) {
    const stay = await this.prisma.stay.findFirst({ where: { id, userId } });
    if (!stay) {
      throw new NotFoundException('Stay not found.');
    }
    return stay;
  }

  async create(userId: string, dto: CreateStayDto) {
    await assertUnitAndTenantOwned(
      this.prisma,
      userId,
      dto.unitId,
      dto.tenantId,
      TenantType.GUEST,
    );

    const checkIn = toCalendarDate(dto.checkIn);
    const checkOut = toCalendarDate(dto.checkOut);
    assertAtLeastOneNight(checkIn, checkOut);

    const stay = await this.prisma.$transaction(async (tx) => {
      await assertUnitIsFree(tx, {
        unitId: dto.unitId,
        from: checkIn,
        until: checkOut,
      });
      const created = await tx.stay.create({
        data: { ...dto, userId, checkIn, checkOut },
      });
      await this.charges.syncStayCharge(tx, created);
      return created;
    });
    return toStayResponse(stay);
  }

  async update(userId: string, id: string, dto: UpdateStayDto) {
    const stay = await this.findOwned(userId, id);
    const checkIn = dto.checkIn ? toCalendarDate(dto.checkIn) : stay.checkIn;
    const checkOut = dto.checkOut
      ? toCalendarDate(dto.checkOut)
      : stay.checkOut;
    assertAtLeastOneNight(checkIn, checkOut);

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.checkIn || dto.checkOut) {
        await assertUnitIsFree(tx, {
          unitId: stay.unitId,
          from: checkIn,
          until: checkOut,
          ignoreStayId: id,
        });
      }
      const saved = await tx.stay.update({
        where: { id },
        data: { ...dto, checkIn, checkOut },
      });
      await this.charges.syncStayCharge(tx, saved);
      return saved;
    });
    return toStayResponse(updated);
  }

  // A cancelled booking is deleted with its unpaid charges. Payments must be
  // deleted first, so money received is never lost by accident.
  async remove(userId: string, id: string) {
    await this.findOwned(userId, id);
    const payments = await this.prisma.payment.count({
      where: { charge: { stayId: id } },
    });
    if (payments > 0) {
      throw new ConflictException(
        'This stay has payments recorded. Delete them first if the booking was cancelled.',
      );
    }
    await this.prisma.stay.delete({ where: { id } });
    return { id };
  }
}
