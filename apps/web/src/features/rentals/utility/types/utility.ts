import type { IYearMonth } from "@/shared/lib/yearMonth";
import type { IBookingUnit } from "@/features/rentals/booking/types/booking";
import type { ChargeStatus } from "@/features/rentals/payment/types/payment";

export type MeterUtility = "ELECTRICITY" | "WATER";

// Dates are calendar dates sent as UTC midnight ("2027-03-31T00:00:00.000Z").
export interface IMeterReading {
  id: string;
  readOn: string;
  previousReading: number;
  currentReading: number;
  // Pesos per kWh or per cubic meter.
  rate: number;
  usage: number;
  amount: number;
}

// The ELECTRICITY, WATER or INTERNET charge a reading or bill put on the lease.
interface IUtilityBill {
  id: string;
  dueDate: string;
  amountDue: number;
  amountPaid: number;
  balance: number;
  status: ChargeStatus;
}

// The lease that gets (or got) a utility bill.
export interface IUtilityLease {
  id: string;
  // The day rent is due each month; a utility bill is due with it.
  dueDay: number;
  tenant: { id: string; fullName: string };
  // The last day the lease covers, null while open-ended. Before the month's
  // default day, the tenant moved out during the month.
  lastDay: string | null;
}

// One metered unit and utility in the month.
export interface IMeterRow {
  unit: IBookingUnit;
  utility: MeterUtility;
  reading: IMeterReading | null;
  // Last month's current reading and the last rate used, to pre-fill.
  suggestedPrevious: number | null;
  suggestedRate: number | null;
  // The lease that gets (or got) the bill; null when the unit has none.
  lease: IUtilityLease | null;
  bill: IUtilityBill | null;
}

export interface IMeterMonth extends IYearMonth {
  // Today, or the month's last day for a past month.
  suggestedReadOn: string;
  rows: IMeterRow[];
}

// Dates in payloads are "YYYY-MM-DD".
export interface IMeterReadingPayload extends IYearMonth {
  unitId: string;
  utility: MeterUtility;
  readOn: string;
  previousReading: number;
  currentReading: number;
  rate: number;
  // Left out: due with the lease's next rent.
  dueDate?: string;
}

// The month's internet bill for a unit, as the owner entered it.
export interface IInternetEntry {
  id: string;
  billedOn: string;
  amount: number;
}

// One unit with internet in the month.
export interface IInternetRow {
  unit: IBookingUnit;
  entry: IInternetEntry | null;
  // The last amount entered for the unit, to pre-fill.
  suggestedAmount: number | null;
  // The lease that gets (or got) the bill; null when the unit has none.
  lease: IUtilityLease | null;
  bill: IUtilityBill | null;
}

export interface IInternetMonth extends IYearMonth {
  // Today, or the month's last day for a past month.
  suggestedBilledOn: string;
  rows: IInternetRow[];
}

// Dates in payloads are "YYYY-MM-DD".
export interface IInternetBillPayload extends IYearMonth {
  unitId: string;
  billedOn: string;
  amount: number;
  // Left out: due with the lease's next rent.
  dueDate?: string;
}
