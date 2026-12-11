import type { MaintenancePerson, Prisma } from '@prisma/client';

export const REQUEST_INCLUDE = {
  unit: {
    select: {
      id: true,
      label: true,
      property: { select: { id: true, name: true } },
    },
  },
  tenant: { select: { id: true, type: true, fullName: true, phone: true } },
  assignee: { select: { id: true, name: true, phone: true, trade: true } },
} satisfies Prisma.MaintenanceRequestInclude;

type RequestWithDetails = Prisma.MaintenanceRequestGetPayload<{
  include: typeof REQUEST_INCLUDE;
}>;

// Money leaves the API as numbers (see toExpenseResponse).
export function toMaintenanceRequestResponse(request: RequestWithDetails) {
  return {
    ...request,
    cost: request.cost === null ? null : Number(request.cost),
  };
}

export function toMaintenancePersonResponse(
  person: MaintenancePerson,
  openRequestCount: number,
) {
  return { ...person, openRequestCount };
}
