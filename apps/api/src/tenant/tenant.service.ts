import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TenantType } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import {
  liveLeaseWhere,
  liveStayWhere,
  summarizeBookings,
} from '@/booking/booking-timeline';
import { toLeaseResponse, toStayResponse } from '@/booking/booking-response';
import { getManilaToday } from '@/common/dates/calendar-date';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { CreateEmergencyContactDto } from './dto/create-emergency-contact.dto';
import { UpdateEmergencyContactDto } from './dto/update-emergency-contact.dto';

const TENANT_NOT_FOUND = 'Tenant not found.';
const UNIT_WITH_PROPERTY = {
  select: {
    id: true,
    label: true,
    property: { select: { id: true, name: true } },
  },
} as const;
const TENANT_NAME = { select: { id: true, fullName: true } } as const;

@Injectable()
export class TenantService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertOwned(userId: string, id: string) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id, userId },
      select: { id: true, type: true },
    });
    if (!tenant) {
      throw new NotFoundException(TENANT_NOT_FOUND);
    }
    return tenant;
  }

  create(userId: string, dto: CreateTenantDto) {
    return this.prisma.tenant.create({ data: { ...dto, userId } });
  }

  // The list shows where each tenant is staying now, or next.
  async findAllForUser(userId: string, type?: TenantType) {
    const today = getManilaToday();
    const tenants = await this.prisma.tenant.findMany({
      where: { userId, ...(type && { type }) },
      orderBy: { fullName: 'asc' },
      include: {
        leases: {
          where: liveLeaseWhere(today),
          orderBy: { startDate: 'asc' },
          take: 2,
          include: { tenant: TENANT_NAME, unit: UNIT_WITH_PROPERTY },
        },
        stays: {
          where: liveStayWhere(today),
          orderBy: { checkIn: 'asc' },
          take: 2,
          include: { tenant: TENANT_NAME, unit: UNIT_WITH_PROPERTY },
        },
      },
    });

    return tenants.map(({ leases, stays, ...tenant }) => {
      const { current, next } = summarizeBookings(leases, stays, today);
      const units = new Map(
        [...leases, ...stays].map((booking) => [booking.id, booking.unit]),
      );
      const withUnit = (booking: typeof current) =>
        booking && { ...booking, unit: units.get(booking.id) };
      return {
        ...tenant,
        currentBooking: withUnit(current),
        nextBooking: withUnit(next),
      };
    });
  }

  async findOne(userId: string, id: string) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id, userId },
      include: {
        emergencyContacts: { orderBy: { createdAt: 'asc' } },
        leases: {
          orderBy: { startDate: 'desc' },
          include: { unit: UNIT_WITH_PROPERTY },
        },
        stays: {
          orderBy: { checkIn: 'desc' },
          include: { unit: UNIT_WITH_PROPERTY },
        },
      },
    });
    if (!tenant) {
      throw new NotFoundException(TENANT_NOT_FOUND);
    }

    return {
      ...tenant,
      leases: tenant.leases.map(toLeaseResponse),
      stays: tenant.stays.map(toStayResponse),
    };
  }

  async update(userId: string, id: string, dto: UpdateTenantDto) {
    await this.assertOwned(userId, id);
    return this.prisma.tenant.update({ where: { id }, data: dto });
  }

  // Rent history must stay attached to a person, so only a tenant without
  // leases or stays can be deleted. Emergency contacts go with them.
  async remove(userId: string, id: string) {
    await this.assertOwned(userId, id);
    const bookings =
      (await this.prisma.lease.count({ where: { tenantId: id } })) +
      (await this.prisma.stay.count({ where: { tenantId: id } }));
    if (bookings > 0) {
      throw new ConflictException(
        "This tenant has lease or stay history, so they can't be deleted.",
      );
    }
    await this.prisma.tenant.delete({ where: { id } });
    return { id };
  }

  async addEmergencyContact(
    userId: string,
    tenantId: string,
    dto: CreateEmergencyContactDto,
  ) {
    const tenant = await this.assertOwned(userId, tenantId);
    // Short stays don't keep emergency contacts.
    if (tenant.type === TenantType.GUEST) {
      throw new BadRequestException("Guests don't have emergency contacts.");
    }
    return this.prisma.emergencyContact.create({
      data: { ...dto, tenantId },
    });
  }

  private async assertContactOwned(userId: string, id: string) {
    const contact = await this.prisma.emergencyContact.findFirst({
      where: { id, tenant: { userId } },
      select: { id: true },
    });
    if (!contact) {
      throw new NotFoundException('Emergency contact not found.');
    }
  }

  async updateEmergencyContact(
    userId: string,
    id: string,
    dto: UpdateEmergencyContactDto,
  ) {
    await this.assertContactOwned(userId, id);
    return this.prisma.emergencyContact.update({ where: { id }, data: dto });
  }

  async removeEmergencyContact(userId: string, id: string) {
    await this.assertContactOwned(userId, id);
    await this.prisma.emergencyContact.delete({ where: { id } });
    return { id };
  }
}
