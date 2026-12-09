import { Prisma } from '@prisma/client';

// P2002: a write broke a unique constraint (e.g. a second property with the
// same name for one user). Services turn it into a 409.
export function isUniqueViolation(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}
