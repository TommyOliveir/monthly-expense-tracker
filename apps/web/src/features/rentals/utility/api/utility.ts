import { del, get, post } from "@/shared/api/client";
import type { IYearMonth } from "@/shared/lib/yearMonth";
import type {
  IInternetBillPayload,
  IInternetMonth,
  IInternetRow,
  IMeterMonth,
  IMeterReadingPayload,
  IMeterRow,
} from "../types/utility";

export function fetchMeterReadings({ year, month }: IYearMonth) {
  const query = new URLSearchParams({
    year: String(year),
    month: String(month),
  });
  return get<IMeterMonth>(`/meter-readings?${query.toString()}`);
}

// Saves or replaces the month's reading; the API bills the lease.
export function saveMeterReading(payload: IMeterReadingPayload) {
  return post<IMeterRow, IMeterReadingPayload>("/meter-readings", payload);
}

export function deleteMeterReading(id: string) {
  return del<{ id: string }>(`/meter-readings/${id}`);
}

export function fetchInternetBills({ year, month }: IYearMonth) {
  const query = new URLSearchParams({
    year: String(year),
    month: String(month),
  });
  return get<IInternetMonth>(`/internet-bills?${query.toString()}`);
}

// Saves or replaces the month's internet bill; the API charges the lease.
export function saveInternetBill(payload: IInternetBillPayload) {
  return post<IInternetRow, IInternetBillPayload>("/internet-bills", payload);
}

export function deleteInternetBill(id: string) {
  return del<{ id: string }>(`/internet-bills/${id}`);
}
