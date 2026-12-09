import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { AttachmentService } from '@/attachment/attachment.service';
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
      const unit = await this.prisma.unit.create({
        data: { ...dto, propertyId, userId },
      });
      return toUnitResponse(unit);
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
      const unit = await this.prisma.unit.update({ where: { id }, data: dto });
      return toUnitResponse(unit);
    } catch (error: unknown) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(DUPLICATE_LABEL);
      }
      throw error;
    }
  }

  // The rows go first (cascade), then the files in R2.
  async remove(userId: string, id: string) {
    await this.assertOwned(userId, id);
    const keys = await this.attachments.findKeysForUnit(id);
    await this.prisma.unit.delete({ where: { id } });
    await this.attachments.deleteObjects(keys);
    return { id };
  }
}
