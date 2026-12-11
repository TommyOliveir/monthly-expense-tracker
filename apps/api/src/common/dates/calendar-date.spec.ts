import {
  addDays,
  daysBetween,
  getManilaToday,
  toCalendarDate,
} from './calendar-date';

describe('calendar dates', () => {
  it('should treat a calendar date as UTC midnight', () => {
    expect(toCalendarDate('2027-01-31').toISOString()).toBe(
      '2027-01-31T00:00:00.000Z',
    );
  });

  it("should use Manila's date for today", () => {
    // 4:30 PM UTC on Dec 7 is already 12:30 AM on Dec 8 in Manila.
    expect(
      getManilaToday(new Date('2026-12-07T16:30:00.000Z')).toISOString(),
    ).toBe('2026-12-08T00:00:00.000Z');
  });

  it('should count nights between two dates', () => {
    const checkIn = toCalendarDate('2027-02-27');
    expect(daysBetween(checkIn, addDays(checkIn, 3))).toBe(3);
    expect(addDays(checkIn, 3).toISOString()).toBe('2027-03-02T00:00:00.000Z');
  });
});
