import { BadRequestException, NotFoundException } from '@nestjs/common';
import { TenantType } from '@prisma/client';
import type { PrismaService } from '@/prisma/prisma.service';

const WRONG_TYPE: Record<TenantType, string> = {
  // A lease needs a tenant, so a guest was picked.
  TENANT:
    'Only tenants can have a lease. This person is a guest: book a short stay instead.',
  // A stay needs a guest, so a tenant was picked.
  GUEST:
    'Only guests can book a short stay. This person is a tenant: add a lease instead.',
};

// Both the unit and the person of a new booking must belong to the caller,
// and the person must be the right kind: a tenant for a lease, a guest for a
// stay.
export async function assertUnitAndTenantOwned(
  prisma: PrismaService,
  userId: string,
  unitId: string,
  tenantId: string,
  type: TenantType,
) {
  const [unit, tenant] = await Promise.all([
    prisma.unit.findFirst({
      where: { id: unitId, userId },
      select: { id: true },
    }),
    prisma.tenant.findFirst({
      where: { id: tenantId, userId },
      select: { type: true },
    }),
  ]);
  if (!unit) throw new NotFoundException('Unit not found.');
  if (!tenant) throw new NotFoundException('Tenant not found.');
  if (tenant.type !== type) throw new BadRequestException(WRONG_TYPE[type]);
}
