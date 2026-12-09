import { NotFoundException } from '@nestjs/common';
import type { PrismaService } from '@/prisma/prisma.service';

// Both the unit and the tenant of a new booking must belong to the caller.
export async function assertUnitAndTenantOwned(
  prisma: PrismaService,
  userId: string,
  unitId: string,
  tenantId: string,
) {
  const [unit, tenant] = await Promise.all([
    prisma.unit.findFirst({
      where: { id: unitId, userId },
      select: { id: true },
    }),
    prisma.tenant.findFirst({
      where: { id: tenantId, userId },
      select: { id: true },
    }),
  ]);
  if (!unit) throw new NotFoundException('Unit not found.');
  if (!tenant) throw new NotFoundException('Tenant not found.');
}
