import { toCalendarDate } from '@/common/dates/calendar-date';
import { summarizeBookings } from './booking-timeline';

const today = toCalendarDate('2027-03-10');
const tenant = { id: 'tenant-1', fullName: 'Maria Santos' };
const guest = { id: 'tenant-2', fullName: 'Ken Tan' };

describe('summarizeBookings', () => {
  it('should report the stay covering today and the lease that follows', () => {
    const result = summarizeBookings(
      [
        {
          id: 'lease-1',
          startDate: toCalendarDate('2027-04-01'),
          endDate: null,
          tenant,
        },
      ],
      [
        {
          id: 'stay-1',
          checkIn: toCalendarDate('2027-03-08'),
          checkOut: toCalendarDate('2027-03-12'),
          tenant: guest,
        },
      ],
      today,
    );

    expect(result.current).toMatchObject({
      kind: 'STAY',
      tenantName: 'Ken Tan',
    });
    expect(result.next).toMatchObject({ kind: 'LEASE', id: 'lease-1' });
  });

  it('should report nothing current when the next booking starts later', () => {
    const result = summarizeBookings(
      [],
      [
        {
          id: 'stay-2',
          checkIn: toCalendarDate('2027-03-11'),
          checkOut: toCalendarDate('2027-03-13'),
          tenant: guest,
        },
      ],
      today,
    );

    expect(result.current).toBeNull();
    expect(result.next).toMatchObject({ id: 'stay-2' });
  });
});
