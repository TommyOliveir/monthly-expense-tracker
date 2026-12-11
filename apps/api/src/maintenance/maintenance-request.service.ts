import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ChargeKind,
  MaintenanceStatus,
  Prisma,
  type MaintenanceRequest,
} from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { AttachmentService } from '@/attachment/attachment.service';
import { getManilaToday, toCalendarDate } from '@/common/dates/calendar-date';
import {
  REQUEST_INCLUDE,
  toMaintenanceRequestResponse,
} from './maintenance-response';
import { statusForAssignee } from './maintenance-rules';
import { CreateMaintenanceRequestDto } from './dto/create-maintenance-request.dto';
import { UpdateMaintenanceRequestDto } from './dto/update-maintenance-request.dto';
import { SetMaintenanceStatusDto } from './dto/set-maintenance-status.dto';
import { BillMaintenanceRequestDto } from './dto/bill-maintenance-request.dto';

// undefined keeps the stored date, null clears it.
function toOptionalDate(value: string | null | undefined) {
  if (value === undefined) return undefined;
  return value ? toCalendarDate(value) : null;
}

function assertPaidDateHasCost(
  cost: Prisma.Decimal | number | null,
  costPaidOn: Date | null,
) {
  if (costPaidOn && cost === null) {
    throw new BadRequestException(
      'Enter the cost before the date it was paid.',
    );
  }
}

@Injectable()
export class MaintenanceRequestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachments: AttachmentService,
  ) {}

  private async findOwned(userId: string, id: string) {
    const request = await this.prisma.maintenanceRequest.findFirst({
      where: { id, userId },
    });
    if (!request) {
      throw new NotFoundException('Maintenance request not found.');
    }
    return request;
  }

  private async assertTenantOwned(userId: string, tenantId: string) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, userId },
      select: { id: true },
    });
    if (!tenant) throw new NotFoundException('Tenant not found.');
  }

  // Only active people take new work.
  private async assertAssigneeAvailable(userId: string, assigneeId: string) {
    const person = await this.prisma.maintenancePerson.findFirst({
      where: { id: assigneeId, userId },
      select: { name: true, isActive: true },
    });
    if (!person) throw new NotFoundException('Maintenance person not found.');
    if (!person.isActive) {
      throw new BadRequestException(
        `${person.name} is marked inactive. Reactivate them first.`,
      );
    }
  }

  private async respond(id: string) {
    const request = await this.prisma.maintenanceRequest.findUniqueOrThrow({
      where: { id },
      include: REQUEST_INCLUDE,
    });
    return toMaintenanceRequestResponse(request);
  }

  async findAll(userId: string) {
    const requests = await this.prisma.maintenanceRequest.findMany({
      where: { userId },
      include: REQUEST_INCLUDE,
      orderBy: [{ reportedOn: 'desc' }, { createdAt: 'desc' }],
    });
    return requests.map(toMaintenanceRequestResponse);
  }

  async create(userId: string, dto: CreateMaintenanceRequestDto) {
    const unit = await this.prisma.unit.findFirst({
      where: { id: dto.unitId, userId },
      select: { id: true },
    });
    if (!unit) throw new NotFoundException('Unit not found.');
    if (dto.tenantId) await this.assertTenantOwned(userId, dto.tenantId);
    if (dto.assigneeId) {
      await this.assertAssigneeAvailable(userId, dto.assigneeId);
    }

    const costPaidOn = toOptionalDate(dto.costPaidOn) ?? null;
    assertPaidDateHasCost(dto.cost ?? null, costPaidOn);

    const created = await this.prisma.maintenanceRequest.create({
      data: {
        ...dto,
        userId,
        status: statusForAssignee(
          MaintenanceStatus.OPEN,
          dto.assigneeId ?? null,
        ),
        reportedOn: dto.reportedOn
          ? toCalendarDate(dto.reportedOn)
          : getManilaToday(),
        scheduledOn: toOptionalDate(dto.scheduledOn),
        costPaidOn,
      },
    });
    return this.respond(created.id);
  }

  async update(userId: string, id: string, dto: UpdateMaintenanceRequestDto) {
    const request = await this.findOwned(userId, id);
    if (dto.tenantId) await this.assertTenantOwned(userId, dto.tenantId);
    if (dto.assigneeId && dto.assigneeId !== request.assigneeId) {
      await this.assertAssigneeAvailable(userId, dto.assigneeId);
    }

    const cost = dto.cost === undefined ? request.cost : dto.cost;
    // Removing the cost removes the date it was paid with it.
    const costPaidOn = cost === null ? null : toOptionalDate(dto.costPaidOn);
    assertPaidDateHasCost(
      cost,
      costPaidOn === undefined ? request.costPaidOn : costPaidOn,
    );
    const assigneeId =
      dto.assigneeId === undefined ? request.assigneeId : dto.assigneeId;

    await this.prisma.maintenanceRequest.update({
      where: { id },
      data: {
        ...dto,
        status: statusForAssignee(request.status, assigneeId),
        reportedOn: toOptionalDate(dto.reportedOn) ?? undefined,
        scheduledOn: toOptionalDate(dto.scheduledOn),
        costPaidOn,
      },
    });
    return this.respond(id);
  }

  async setStatus(userId: string, id: string, dto: SetMaintenanceStatusDto) {
    const request = await this.findOwned(userId, id);
    if (dto.status === MaintenanceStatus.ASSIGNED && !request.assigneeId) {
      throw new BadRequestException('Assign someone to it first.');
    }

    let completedOn: Date | null = null;
    if (dto.status === MaintenanceStatus.DONE) {
      completedOn = dto.completedOn
        ? toCalendarDate(dto.completedOn)
        : getManilaToday();
      if (completedOn < request.reportedOn) {
        throw new BadRequestException(
          "It can't be done before it was reported.",
        );
      }
    }

    await this.prisma.maintenanceRequest.update({
      where: { id },
      data: { status: dto.status, completedOn },
    });
    return this.respond(id);
  }

  // The lease or stay through which the tenant was living in the unit when
  // they reported the repair.
  private async findBookingAt(request: MaintenanceRequest, tenantId: string) {
    const on = request.reportedOn;
    const lease = await this.prisma.lease.findFirst({
      where: {
        userId: request.userId,
        tenantId,
        unitId: request.unitId,
        startDate: { lte: on },
        OR: [
          { endedOn: { gte: on } },
          { endedOn: null, OR: [{ endDate: null }, { endDate: { gte: on } }] },
        ],
      },
      orderBy: { startDate: 'desc' },
      select: { id: true },
    });
    if (lease) return { leaseId: lease.id };

    const stay = await this.prisma.stay.findFirst({
      where: {
        userId: request.userId,
        tenantId,
        unitId: request.unitId,
        checkIn: { lte: on },
        checkOut: { gte: on },
      },
      orderBy: { checkIn: 'desc' },
      select: { id: true },
    });
    return stay ? { stayId: stay.id } : null;
  }

  /**
   * Bills the repair to the tenant who reported it, as an OTHER charge on
   * their lease or stay. A repair is billed at most once.
   */
  async bill(userId: string, id: string, dto: BillMaintenanceRequestDto) {
    const request = await this.findOwned(userId, id);
    if (request.chargeId) {
      throw new ConflictException('This repair is already billed.');
    }
    if (!request.tenantId) {
      throw new BadRequestException(
        'Choose the tenant who reported it before billing them.',
      );
    }
    const amount = dto.amount ?? request.cost;
    if (amount === null || Number(amount) <= 0) {
      throw new BadRequestException('Enter the amount to bill.');
    }
    const parent = await this.findBookingAt(request, request.tenantId);
    if (!parent) {
      throw new ConflictException(
        "The tenant had no lease or stay on this unit on the day it was reported, so there's nothing to bill it to.",
      );
    }

    await this.prisma.$transaction(async (tx) => {
      const charge = await tx.charge.create({
        data: {
          ...parent,
          userId,
          kind: ChargeKind.OTHER,
          description:
            dto.description ?? `Repair: ${request.title}`.slice(0, 100),
          amountDue: amount,
          dueDate: toCalendarDate(dto.dueDate),
        },
      });
      // Only if nobody billed it in the meantime; otherwise the charge rolls
      // back with the transaction.
      const linked = await tx.maintenanceRequest.updateMany({
        where: { id, chargeId: null },
        data: { chargeId: charge.id },
      });
      if (linked.count === 0) {
        throw new ConflictException('This repair is already billed.');
      }
    });
    return this.respond(id);
  }

  // Photos go with it: rows by cascade, then their files in R2. A bill sent
  // to the tenant stays.
  async remove(userId: string, id: string) {
    await this.findOwned(userId, id);
    const keys = await this.attachments.findKeysForMaintenanceRequest(id);
    await this.prisma.maintenanceRequest.delete({ where: { id } });
    await this.attachments.deleteObjects(keys);
    return { id };
  }
}
