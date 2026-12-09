import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { AttachmentService } from '@/attachment/attachment.service';
import { liveBookingsInclude } from '@/booking/booking-timeline';
import { getManilaToday } from '@/common/dates/calendar-date';
import { isUniqueViolation } from '@/common/prisma/is-unique-violation';
import { CreateUnitDto } from './dto/create-unit.dto';
import { UpdateUnitDto } from './dto/update-unit.dto';
import { toUnitResponse } from './unit-response';

const DUPLICATE_LABEL = 'This property already has a unit with that label.';

@Injectable()
export class UnitService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachments: AttachmentService,
  ) {}

  private async assertOwned(userId: string, id: string) {
    const unit = await this.prisma.unit.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!unit) {
      throw new NotFoundException('Unit not found.');
    }
  }

  async create(userId: string, propertyId: string, dto: CreateUnitDto) {
    const property = await this.prisma.property.findFirst({
      where: { id: propertyId, userId },
      select: { id: true },
    });
    if (!property) {
      throw new NotFoundException('Property not found.');
    }

    try {
      const today = getManilaToday();
      const unit = await this.prisma.unit.create({
        data: { ...dto, propertyId, userId },
        include: liveBookingsInclude(today),
      });
      return toUnitResponse(unit, today);
    } catch (error: unknown) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(DUPLICATE_LABEL);
      }
      throw error;
    }
  }

  async update(userId: string, id: string, dto: UpdateUnitDto) {
    await this.assertOwned(userId, id);

    try {
      const today = getManilaToday();
      const unit = await this.prisma.unit.update({
        where: { id },
        data: dto,
        include: liveBookingsInclude(today),
      });
      return toUnitResponse(unit, today);
    } catch (error: unknown) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(DUPLICATE_LABEL);
      }
      throw error;
    }
  }

  // The rows go first (cascade), then the files in R2. Rent history blocks
  // it (see Lease in the schema).
  async remove(userId: string, id: string) {
    await this.assertOwned(userId, id);
    const bookings =
      (await this.prisma.lease.count({ where: { unitId: id } })) +
      (await this.prisma.stay.count({ where: { unitId: id } }));
    if (bookings > 0) {
      throw new ConflictException(
        "This unit has lease or stay history, so it can't be deleted.",
      );
    }

    const keys = await this.attachments.findKeysForUnit(id);
    await this.prisma.unit.delete({ where: { id } });
    await this.attachments.deleteObjects(keys);
    return { id };
  }
}
