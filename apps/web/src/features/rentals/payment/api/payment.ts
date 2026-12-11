import { del, get, patch, post } from "@/shared/api/client";
import type { IYearMonth } from "@/shared/lib/yearMonth";
import type {
  ICharge,
  IChargePayload,
  IPayment,
  IPaymentPayload,
  IRecentPayment,
  IUpdateChargePayload,
} from "../types/payment";

export function fetchMonthCharges({ year, month }: IYearMonth) {
  const query = new URLSearchParams({
    year: String(year),
    month: String(month),
  });
  return get<ICharge[]>(`/charges?${query.toString()}`);
}

// Unpaid charges that are overdue or due within 7 days.
export function fetchDueCharges() {
  return get<ICharge[]>("/charges/due");
}

// The latest payments received, newest first.
export function fetchRecentPayments() {
  return get<IRecentPayment[]>("/payments/recent");
}

export function fetchLeaseCharges(leaseId: string) {
  return get<ICharge[]>(`/leases/${leaseId}/charges`);
}

export function fetchStayCharges(stayId: string) {
  return get<ICharge[]>(`/stays/${stayId}/charges`);
}

export function createCharge(payload: IChargePayload) {
  return post<ICharge, IChargePayload>("/charges", payload);
}

export function updateCharge(id: string, payload: IUpdateChargePayload) {
  return patch<ICharge, IUpdateChargePayload>(`/charges/${id}`, payload);
}

export function deleteCharge(id: string) {
  return del<{ id: string }>(`/charges/${id}`);
}

export function recordPayment(chargeId: string, payload: IPaymentPayload) {
  return post<IPayment, IPaymentPayload>(
    `/charges/${chargeId}/payments`,
    payload,
  );
}

export function deletePayment(id: string) {
  return del<{ id: string }>(`/payments/${id}`);
}
