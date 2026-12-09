import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Property, Unit } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { AttachmentService } from '@/attachment/attachment.service';
import { isUniqueViolation } from '@/common/prisma/is-unique-violation';
import { toUnitResponse } from '@/unit/unit-response';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';

const DUPLICATE_NAME = 'You already have a property with that name.';
const WITH_UNITS = { units: { orderBy: { label: 'asc' } } } as const;

function toPropertyResponse(property: Property & { units: Unit[] }) {
  return { ...property, units: property.units.map(toUnitResponse) };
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
    try {
      const property = await this.prisma.property.create({
        data: { ...dto, userId },
        include: WITH_UNITS,
      });
      return toPropertyResponse(property);
    } catch (error: unknown) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(DUPLICATE_NAME);
      }
      throw error;
    }
  }

  async findAllForUser(userId: string) {
    const properties = await this.prisma.property.findMany({
      where: { userId },
      include: WITH_UNITS,
      orderBy: { name: 'asc' },
    });
    return properties.map(toPropertyResponse);
  }

  async findOne(userId: string, id: string) {
    const property = await this.prisma.property.findFirst({
      where: { id, userId },
      include: WITH_UNITS,
    });
    if (!property) {
      throw new NotFoundException('Property not found.');
    }
    return toPropertyResponse(property);
  }

  async update(userId: string, id: string, dto: UpdatePropertyDto) {
    await this.assertOwned(userId, id);

    try {
      const property = await this.prisma.property.update({
        where: { id },
        data: dto,
        include: WITH_UNITS,
      });
      return toPropertyResponse(property);
    } catch (error: unknown) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(DUPLICATE_NAME);
      }
      throw error;
    }
  }

  // Units and attachment rows go with the property (cascade); their files in
  // R2 are removed afterwards.
  async remove(userId: string, id: string) {
    await this.assertOwned(userId, id);
    const keys = await this.attachments.findKeysForProperty(id);
    await this.prisma.property.delete({ where: { id } });
    await this.attachments.deleteObjects(keys);
    return { id };
  }
}
