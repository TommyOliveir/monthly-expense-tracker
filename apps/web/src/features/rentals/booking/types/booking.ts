type LeaseStatus = "ACTIVE" | "ENDED" | "TERMINATED";

export type StaySource = "DIRECT" | "AIRBNB" | "BOOKING" | "OTHER";

// Dates are calendar dates sent as UTC midnight ("2027-01-01T00:00:00.000Z").
export interface ILease {
  id: string;
  unitId: string;
  tenantId: string;
  startDate: string;
  endDate: string | null;
  monthlyRent: number;
  dueDay: number;
  advanceMonths: number;
  depositMonths: number;
  depositAmount: number;
  status: LeaseStatus;
  endedOn: string | null;
  notes: string | null;
}

export interface IStay {
  id: string;
  unitId: string;
  tenantId: string;
  checkIn: string;
  checkOut: string;
  nightlyRate: number;
  guests: number;
  cleaningFee: number;
  source: StaySource;
  notes: string | null;
}

export interface IBookingUnit {
  id: string;
  label: string;
  property: { id: string; name: string };
}

export interface ILeaseWithUnit extends ILease {
  unit: IBookingUnit;
}

export interface IStayWithUnit extends IStay {
  unit: IBookingUnit;
}

// Dates in payloads are "YYYY-MM-DD".
export interface ILeasePayload {
  unitId: string;
  tenantId: string;
  startDate: string;
  endDate: string | null;
  monthlyRent: number;
  dueDay: number;
  advanceMonths: number;
  depositMonths: number;
  depositAmount: number;
  notes: string | null;
}

export type IUpdateLeasePayload = Omit<ILeasePayload, "unitId" | "tenantId">;

export interface IEndLeasePayload {
  endedOn: string;
}

export interface IStayPayload {
  unitId: string;
  tenantId: string;
  checkIn: string;
  checkOut: string;
  nightlyRate: number;
  guests: number;
  cleaningFee: number;
  source: StaySource;
  notes: string | null;
}

export type IUpdateStayPayload = Omit<IStayPayload, "unitId" | "tenantId">;
