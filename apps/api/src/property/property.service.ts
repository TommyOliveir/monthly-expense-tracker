import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { AttachmentService } from '@/attachment/attachment.service';
import { liveBookingsInclude } from '@/booking/booking-timeline';
import { getManilaToday } from '@/common/dates/calendar-date';
import { isUniqueViolation } from '@/common/prisma/is-unique-violation';
import { toUnitResponse } from '@/unit/unit-response';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';

const DUPLICATE_NAME = 'You already have a property with that name.';

function withUnits(today: Date) {
  return {
    units: { orderBy: { label: 'asc' }, include: liveBookingsInclude(today) },
  } satisfies Prisma.PropertyInclude;
}

type PropertyWithUnits = Prisma.PropertyGetPayload<{
  include: ReturnType<typeof withUnits>;
}>;

function toPropertyResponse(property: PropertyWithUnits, today: Date) {
  return {
    ...property,
    units: property.units.map((unit) => toUnitResponse(unit, today)),
  };
}

@Injectable()
export class PropertyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachments: AttachmentService,
  ) {}

  private async assertOwned(userId: string, id: string) {
    const property = await this.prisma.property.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!property) {
      throw new NotFoundException('Property not found.');
    }
  }

  async create(userId: string, dto: CreatePropertyDto) {
    const today = getManilaToday();
    try {
      const property = await this.prisma.property.create({
        data: { ...dto, userId },
        include: withUnits(today),
      });
      return toPropertyResponse(property, today);
    } catch (error: unknown) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(DUPLICATE_NAME);
      }
      throw error;
    }
  }

  async findAllForUser(userId: string) {
    const today = getManilaToday();
    const properties = await this.prisma.property.findMany({
      where: { userId },
      include: withUnits(today),
      orderBy: { name: 'asc' },
    });
    return properties.map((property) => toPropertyResponse(property, today));
  }

  async findOne(userId: string, id: string) {
    const today = getManilaToday();
    const property = await this.prisma.property.findFirst({
      where: { id, userId },
      include: withUnits(today),
    });
    if (!property) {
      throw new NotFoundException('Property not found.');
    }
    return toPropertyResponse(property, today);
  }

  async update(userId: string, id: string, dto: UpdatePropertyDto) {
    await this.assertOwned(userId, id);
    const today = getManilaToday();

    try {
      const property = await this.prisma.property.update({
        where: { id },
        data: dto,
        include: withUnits(today),
      });
      return toPropertyResponse(property, today);
    } catch (error: unknown) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(DUPLICATE_NAME);
      }
      throw error;
    }
  }

  // Units and attachment rows go with the property (cascade); their files in
  // R2 are removed afterwards. Rent history blocks it (see Lease in the schema).
  async remove(userId: string, id: string) {
    await this.assertOwned(userId, id);
    const bookings =
      (await this.prisma.lease.count({ where: { unit: { propertyId: id } } })) +
      (await this.prisma.stay.count({ where: { unit: { propertyId: id } } }));
    if (bookings > 0) {
      throw new ConflictException(
        "This property has lease or stay history, so it can't be deleted.",
      );
    }

    const keys = await this.attachments.findKeysForProperty(id);
    await this.prisma.property.delete({ where: { id } });
    await this.attachments.deleteObjects(keys);
    return { id };
  }
}
