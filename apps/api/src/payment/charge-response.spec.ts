import { Prisma } from '@prisma/client';
import { toCalendarDate } from '@/common/dates/calendar-date';
import { getChargeStatus } from './charge-response';

const charge = {
  amountDue: new Prisma.Decimal('18000.00'),
  dueDate: toCalendarDate('2027-03-05'),
};
const today = toCalendarDate('2027-03-05');

function paid(...amounts: string[]) {
  return amounts.map((amount) => ({ amount: new Prisma.Decimal(amount) }));
}

describe('getChargeStatus', () => {
  it('should be unpaid until the day after it is due', () => {
    expect(getChargeStatus(charge, [], today).status).toBe('UNPAID');
    expect(
      getChargeStatus(charge, [], toCalendarDate('2027-03-06')).status,
    ).toBe('OVERDUE');
  });

  it('should be partial while part of it is paid', () => {
    const result = getChargeStatus(charge, paid('5000.00'), today);

    expect(result.status).toBe('PARTIAL');
    expect(result.balance.toFixed(2)).toBe('13000.00');
  });

  it('should still be overdue when only part is paid late', () => {
    expect(
      getChargeStatus(charge, paid('5000'), toCalendarDate('2027-04-01'))
        .status,
    ).toBe('OVERDUE');
  });

  it('should be paid once the payments add up', () => {
    const result = getChargeStatus(charge, paid('9000.50', '8999.50'), today);

    expect(result.status).toBe('PAID');
    expect(result.balance.isZero()).toBe(true);
  });
});
