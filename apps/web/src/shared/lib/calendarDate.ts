// Booking dates are "YYYY-MM-DD" in forms and UTC midnight ISO strings from
// the API. Both compare correctly as strings once cut to 10 characters.

const DAY_MS = 24 * 60 * 60 * 1000;

/** The API's "2027-01-01T00:00:00.000Z" as "2027-01-01" for date inputs. */
export function toDateInput(isoDate: string) {
  return isoDate.slice(0, 10);
}

/** Today in the Philippines, where the units are, as "YYYY-MM-DD". */
export function getManilaToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function addDays(dateInput: string, days: number) {
  const date = new Date(`${dateInput}T00:00:00Z`);
  return new Date(date.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export function countNights(checkIn: string, checkOut: string) {
  const from = new Date(`${checkIn}T00:00:00Z`).getTime();
  const to = new Date(`${checkOut}T00:00:00Z`).getTime();
  return Math.round((to - from) / DAY_MS);
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isCalendarDate(value: string) {
  if (!DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}
