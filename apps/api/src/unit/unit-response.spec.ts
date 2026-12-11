import { Prisma, UnitStatus } from '@prisma/client';
import { toCalendarDate } from '@/common/dates/calendar-date';
import { toUnitResponse } from './unit-response';

const today = toCalendarDate('2027-03-10');

const unit = {
  id: 'unit-1',
  label: '12B',
  floor: 12,
  areaSqm: new Prisma.Decimal('28.50'),
  bedrooms: 1,
  bathrooms: 1,
  furnished: true,
  hasElectricMeter: false,
  hasWaterMeter: false,
  hasInternet: false,
  status: UnitStatus.VACANT,
  defaultMonthlyRent: new Prisma.Decimal('18000.00'),
  defaultNightlyRate: null,
  propertyId: 'property-1',
  userId: 'user-1',
  createdAt: today,
  updatedAt: today,
  leases: [],
  stays: [],
  _count: { maintenanceRequests: 0 },
};

describe('toUnitResponse', () => {
  it('should show a unit with a stay covering today as occupied', () => {
    const result = toUnitResponse(
      {
        ...unit,
        stays: [
          {
            id: 'stay-1',
            checkIn: toCalendarDate('2027-03-09'),
            checkOut: toCalendarDate('2027-03-11'),
            nightlyRate: new Prisma.Decimal('2500'),
            guests: 2,
            cleaningFee: new Prisma.Decimal('0'),
            source: 'AIRBNB',
            notes: null,
            createdAt: today,
            updatedAt: today,
            userId: 'user-1',
            unitId: 'unit-1',
            tenantId: 'tenant-1',
            tenant: { id: 'tenant-1', fullName: 'Ken Tan' },
          },
        ],
      },
      today,
    );

    expect(result.status).toBe(UnitStatus.OCCUPIED);
    expect(result.manualStatus).toBe(UnitStatus.VACANT);
    expect(result.currentBooking).toMatchObject({ tenantName: 'Ken Tan' });
    expect(result).not.toHaveProperty('stays');
  });

  it('should keep the manual status when nothing covers today', () => {
    expect(
      toUnitResponse({ ...unit, status: UnitStatus.MAINTENANCE }, today).status,
    ).toBe(UnitStatus.MAINTENANCE);
    // Rows saved as OCCUPIED before it was derived count as vacant.
    expect(
      toUnitResponse({ ...unit, status: UnitStatus.OCCUPIED }, today).status,
    ).toBe(UnitStatus.VACANT);
  });

  it('should return money and area as numbers', () => {
    expect(toUnitResponse(unit, today)).toMatchObject({
      areaSqm: 28.5,
      defaultMonthlyRent: 18000,
      defaultNightlyRate: null,
    });
  });

  it('should count open repairs without changing the status', () => {
    const result = toUnitResponse(
      { ...unit, _count: { maintenanceRequests: 2 } },
      today,
    );

    expect(result.openRepairs).toBe(2);
    expect(result.status).toBe(UnitStatus.VACANT);
    expect(result).not.toHaveProperty('_count');
  });
});
