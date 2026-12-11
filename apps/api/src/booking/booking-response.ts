import type { Lease, Stay } from '@prisma/client';

// Money leaves the API as numbers (see toExpenseResponse).
export function toLeaseResponse<T extends Lease>(lease: T) {
  return {
    ...lease,
    monthlyRent: Number(lease.monthlyRent),
    depositAmount: Number(lease.depositAmount),
  };
}

export function toStayResponse<T extends Stay>(stay: T) {
  return {
    ...stay,
    nightlyRate: Number(stay.nightlyRate),
    cleaningFee: Number(stay.cleaningFee),
  };
}
