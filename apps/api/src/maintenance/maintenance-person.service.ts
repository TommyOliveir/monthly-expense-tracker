import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { toMaintenancePersonResponse } from './maintenance-response';
import { OPEN_MAINTENANCE_STATUSES } from './maintenance-rules';
import { CreateMaintenancePersonDto } from './dto/create-maintenance-person.dto';
import { UpdateMaintenancePersonDto } from './dto/update-maintenance-person.dto';

const OPEN_REQUEST_COUNT = {
  _count: {
    select: {
      requests: { where: { status: { in: OPEN_MAINTENANCE_STATUSES } } },
    },
  },
} as const;

@Injectable()
export class MaintenancePersonService {
  constructor(private readonly prisma: PrismaService) {}

  private async findOwned(userId: string, id: string) {
    const person = await this.prisma.maintenancePerson.findFirst({
      where: { id, userId },
    });
    if (!person) {
      throw new NotFoundException('Maintenance person not found.');
    }
    return person;
  }

  // Active people first, then by name.
  async findAll(userId: string) {
    const people = await this.prisma.maintenancePerson.findMany({
      where: { userId },
      include: OPEN_REQUEST_COUNT,
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });
    return people.map(({ _count, ...person }) =>
      toMaintenancePersonResponse(person, _count.requests),
    );
  }

  async create(userId: string, dto: CreateMaintenancePersonDto) {
    const person = await this.prisma.maintenancePerson.create({
      data: { ...dto, userId },
    });
    return toMaintenancePersonResponse(person, 0);
  }

  async update(userId: string, id: string, dto: UpdateMaintenancePersonDto) {
    await this.findOwned(userId, id);
    const { _count, ...person } = await this.prisma.maintenancePerson.update({
      where: { id },
      data: dto,
      include: OPEN_REQUEST_COUNT,
    });
    return toMaintenancePersonResponse(person, _count.requests);
  }

  // Someone who worked on a request stays on it as history.
  async remove(userId: string, id: string) {
    await this.findOwned(userId, id);
    const requests = await this.prisma.maintenanceRequest.count({
      where: { assigneeId: id },
    });
    if (requests > 0) {
      throw new ConflictException(
        'They have repair history. Mark them inactive instead.',
      );
    }
    await this.prisma.maintenancePerson.delete({ where: { id } });
    return { id };
  }
}
