import { Prisma } from '@prisma/client';
import { isUniqueViolation } from './is-unique-violation';

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError('failed', {
    code,
    clientVersion: 'test',
  });
}

describe('isUniqueViolation', () => {
  it('should detect a unique constraint violation', () => {
    expect(isUniqueViolation(prismaError('P2002'))).toBe(true);
  });

  it('should ignore other Prisma errors and plain errors', () => {
    expect(isUniqueViolation(prismaError('P2025'))).toBe(false);
    expect(isUniqueViolation(new Error('boom'))).toBe(false);
  });
});
