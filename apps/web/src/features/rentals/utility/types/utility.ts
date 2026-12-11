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

// The ELECTRICITY or WATER charge a reading put on the lease.
interface IUtilityBill {
  id: string;
  dueDate: string;
  amountDue: number;
  amountPaid: number;
  balance: number;
  status: ChargeStatus;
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
  lease: {
    id: string;
    // The day rent is due each month; a utility bill is due with it.
    dueDay: number;
    tenant: { id: string; fullName: string };
  } | null;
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
