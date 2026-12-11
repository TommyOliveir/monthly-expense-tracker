import { MeterUtility, Prisma } from '@prisma/client';
import { toCalendarDate } from '@/common/dates/calendar-date';
import {
  describeUtilityCharge,
  getUsage,
  getUtilityAmount,
  getUtilityDueDate,
  leaseCovers,
} from './meter-rules';

const decimal = (value: string) => new Prisma.Decimal(value);

describe('meter rules', () => {
  it('should bill usage times the rate, rounded to the centavo', () => {
    const usage = getUsage(decimal('1234.5'), decimal('1354.5'));

    expect(usage.toString()).toBe('120');
    expect(getUtilityAmount(usage, decimal('14.5')).toFixed(2)).toBe('1740.00');
    expect(getUtilityAmount(decimal('3.33'), decimal('1.5')).toFixed(2)).toBe(
      '5.00',
    );
  });

  it('should make the bill due on the next due day from the reading', () => {
    expect(getUtilityDueDate(toCalendarDate('2027-03-02'), 5)).toEqual(
      toCalendarDate('2027-03-05'),
    );
    expect(getUtilityDueDate(toCalendarDate('2027-03-05'), 5)).toEqual(
      toCalendarDate('2027-03-05'),
    );
    expect(getUtilityDueDate(toCalendarDate('2027-03-31'), 5)).toEqual(
      toCalendarDate('2027-04-05'),
    );
    expect(getUtilityDueDate(toCalendarDate('2027-12-20'), 5)).toEqual(
      toCalendarDate('2028-01-05'),
    );
  });

  it('should describe the readings and the sum', () => {
    expect(
      describeUtilityCharge(
        MeterUtility.ELECTRICITY,
        decimal('1234'),
        decimal('1354'),
        decimal('14.5'),
      ),
    ).toBe('Electricity: 1,234 → 1,354 kWh (120 × ₱14.50)');
    expect(
      describeUtilityCharge(
        MeterUtility.WATER,
        decimal('88'),
        decimal('100.5'),
        decimal('35.125'),
      ),
    ).toBe('Water: 88 → 100.5 m³ (12.5 × ₱35.125)');
  });

  it('should check whether a lease runs on a day', () => {
    const lease = {
      startDate: toCalendarDate('2027-01-01'),
      endDate: toCalendarDate('2027-06-30'),
      endedOn: null,
    };
    const on = toCalendarDate;

    expect(leaseCovers(lease, on('2026-12-31'))).toBe(false);
    expect(leaseCovers(lease, on('2027-01-01'))).toBe(true);
    expect(leaseCovers(lease, on('2027-06-30'))).toBe(true);
    expect(leaseCovers(lease, on('2027-07-01'))).toBe(false);
    expect(
      leaseCovers({ ...lease, endedOn: on('2027-03-15') }, on('2027-03-16')),
    ).toBe(false);
    expect(leaseCovers({ ...lease, endDate: null }, on('2030-01-01'))).toBe(
      true,
    );
  });
});
