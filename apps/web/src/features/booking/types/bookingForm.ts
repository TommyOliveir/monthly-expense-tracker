import type { StaySource } from "./booking";

// Every field stays a string while typing.
export interface ILeaseFormValues {
  unitId: string;
  startDate: string;
  endDate: string;
  monthlyRent: string;
  dueDay: string;
  advanceMonths: string;
  depositMonths: string;
  // Empty means "months × rent".
  depositAmount: string;
  notes: string;
}

export type LeaseFormErrors = Partial<Record<keyof ILeaseFormValues, string>>;

export interface IStayFormValues {
  unitId: string;
  checkIn: string;
  checkOut: string;
  nightlyRate: string;
  guests: string;
  cleaningFee: string;
  source: StaySource;
  notes: string;
}

export type StayFormErrors = Partial<Record<keyof IStayFormValues, string>>;
