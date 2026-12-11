// Leases and stays use calendar dates (Prisma @db.Date). In JavaScript they
// are Dates at UTC midnight, so "2027-01-31" is the same day everywhere.

const DAY_MS = 24 * 60 * 60 * 1000;

// "YYYY-MM-DD" from a DTO -> Date at UTC midnight.
export function toCalendarDate(isoDate: string) {
  return new Date(`${isoDate}T00:00:00.000Z`);
}

export function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS);
}

export function daysBetween(from: Date, to: Date) {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

// The properties are in the Philippines, so "today" (is a unit occupied?)
// is the date in Manila, whatever time zone the server runs in.
export function getManilaToday(now = new Date()) {
  const isoDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  return toCalendarDate(isoDate);
}

// Same day `months` later, or the month's last day when it is shorter
// (Jan 31 + 1 month = Feb 28).
export function addMonths(date: Date, months: number) {
  const index = date.getUTCFullYear() * 12 + date.getUTCMonth() + months;
  const year = Math.floor(index / 12);
  const month = index % 12;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay)));
}

export function endOfMonth(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
}
