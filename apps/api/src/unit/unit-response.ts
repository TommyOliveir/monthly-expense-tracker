import type { Prisma, Unit } from '@prisma/client';

function toNumberOrNull(value: Prisma.Decimal | null) {
  return value === null ? null : Number(value);
}

// Prisma returns Decimal, which JSON-serializes to a string; the API sends
// numbers (see toExpenseResponse).
export function toUnitResponse(unit: Unit) {
  return {
    ...unit,
    areaSqm: toNumberOrNull(unit.areaSqm),
    defaultMonthlyRent: toNumberOrNull(unit.defaultMonthlyRent),
    defaultNightlyRate: toNumberOrNull(unit.defaultNightlyRate),
  };
}
