import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LeaseStatus, TenantType } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { AttachmentService } from '@/attachment/attachment.service';
import {
  addDays,
  getManilaToday,
  toCalendarDate,
} from '@/common/dates/calendar-date';
import { ChargeService } from '@/payment/charge.service';
import { assertUnitIsFree } from './booking-conflict';
import { assertUnitAndTenantOwned } from './booking-ownership';
import { toLeaseResponse } from './booking-response';
import { CreateLeaseDto } from './dto/create-lease.dto';
import { UpdateLeaseDto } from './dto/update-lease.dto';
import { EndLeaseDto } from './dto/end-lease.dto';

const DEFAULT_DEPOSIT_MONTHS = 2;

function assertEndNotBeforeStart(startDate: Date, endDate: Date | null) {
  if (endDate && endDate < startDate) {
    throw new BadRequestException("The end date can't be before the start.");
  }
}

// The first free day after a lease (endDate is its last day).
function freeFrom(endDate: Date | null) {
  return endDate ? addDays(endDate, 1) : null;
}

@Injectable()
export class LeaseService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachments: AttachmentService,
    private readonly charges: ChargeService,
  ) {}

  private async findOwned(userId: string, id: string) {
    const lease = await this.prisma.lease.findFirst({ where: { id, userId } });
    if (!lease) {
      throw new NotFoundException('Lease not found.');
    }
    return lease;
  }

  async create(userId: string, dto: CreateLeaseDto) {
    await assertUnitAndTenantOwned(
      this.prisma,
      userId,
      dto.unitId,
      dto.tenantId,
      TenantType.TENANT,
    );

    const startDate = toCalendarDate(dto.startDate);
    const endDate = dto.endDate ? toCalendarDate(dto.endDate) : null;
    assertEndNotBeforeStart(startDate, endDate);

    const depositMonths = dto.depositMonths ?? DEFAULT_DEPOSIT_MONTHS;
    const depositAmount =
      dto.depositAmount ??
      Math.round(dto.monthlyRent * depositMonths * 100) / 100;

    const lease = await this.prisma.$transaction(async (tx) => {
      await assertUnitIsFree(tx, {
        unitId: dto.unitId,
        from: startDate,
        until: freeFrom(endDate),
      });
      const created = await tx.lease.create({
        data: {
          ...dto,
          userId,
          startDate,
          endDate,
          depositMonths,
          depositAmount,
        },
      });
      await this.charges.syncLeaseCharges(tx, created, getManilaToday());
      return created;
    });
    return toLeaseResponse(lease);
  }

  async update(userId: string, id: string, dto: UpdateLeaseDto) {
    const lease = await this.findOwned(userId, id);
    const changesDates =
      dto.startDate !== undefined || dto.endDate !== undefined;
    if (changesDates && lease.status !== LeaseStatus.ACTIVE) {
      throw new ConflictException("An ended lease's dates can't change.");
    }

    const startDate = dto.startDate
      ? toCalendarDate(dto.startDate)
      : lease.startDate;
    // undefined keeps the end date; null makes the lease open-ended.
    let endDate = lease.endDate;
    if (dto.endDate !== undefined) {
      endDate = dto.endDate ? toCalendarDate(dto.endDate) : null;
    }
    assertEndNotBeforeStart(startDate, endDate);

    const updated = await this.prisma.$transaction(async (tx) => {
      if (changesDates) {
        await assertUnitIsFree(tx, {
          unitId: lease.unitId,
          from: startDate,
          until: freeFrom(endDate),
          ignoreLeaseId: id,
        });
      }
      const saved = await tx.lease.update({
        where: { id },
        data: { ...dto, startDate, endDate },
      });
      await this.charges.syncLeaseCharges(tx, saved, getManilaToday());
      return saved;
    });
    return toLeaseResponse(updated);
  }

  // Closes the lease on the tenant's last day. Before its end date it counts
  // as TERMINATED (ended early), otherwise ENDED.
  async end(userId: string, id: string, dto: EndLeaseDto) {
    const lease = await this.findOwned(userId, id);
    if (lease.status !== LeaseStatus.ACTIVE) {
      throw new ConflictException('This lease has already ended.');
    }

    const endedOn = toCalendarDate(dto.endedOn);
    if (endedOn < lease.startDate) {
      throw new BadRequestException(
        "The last day can't be before the lease starts.",
      );
    }
    // Ending later than planned would need an overlap check: extend the
    // lease's end date instead.
    if (lease.endDate && endedOn > lease.endDate) {
      throw new BadRequestException(
        'That is after the end date. Change the end date to extend the lease.',
      );
    }

    const status =
      lease.endDate && endedOn < lease.endDate
        ? LeaseStatus.TERMINATED
        : LeaseStatus.ENDED;
    // Unpaid rent after the last day goes with it.
    const ended = await this.prisma.$transaction(async (tx) => {
      const closed = await tx.lease.update({
        where: { id },
        data: { status, endedOn },
      });
      await this.charges.syncLeaseCharges(tx, closed, getManilaToday());
      return closed;
    });
    return toLeaseResponse(ended);
  }

  // Lease documents and unpaid charges go with it: rows by cascade, then the
  // files in R2. Once rent is paid, the lease is history: end it instead.
  async remove(userId: string, id: string) {
    await this.findOwned(userId, id);
    const payments = await this.prisma.payment.count({
      where: { charge: { leaseId: id } },
    });
    if (payments > 0) {
      throw new ConflictException(
        'This lease has payments recorded. End it instead of deleting it.',
      );
    }
    const keys = await this.attachments.findKeysForLease(id);
    await this.prisma.lease.delete({ where: { id } });
    await this.attachments.deleteObjects(keys);
    return { id };
  }
}
