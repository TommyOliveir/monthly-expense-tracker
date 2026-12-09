import { del, patch, post } from "@/shared/api/client";
import type {
  IEndLeasePayload,
  ILease,
  ILeasePayload,
  IStay,
  IStayPayload,
  IUpdateLeasePayload,
  IUpdateStayPayload,
} from "../types/booking";

export function createLease(payload: ILeasePayload) {
  return post<ILease, ILeasePayload>("/leases", payload);
}

export function updateLease(id: string, payload: IUpdateLeasePayload) {
  return patch<ILease, IUpdateLeasePayload>(`/leases/${id}`, payload);
}

export function endLease(id: string, payload: IEndLeasePayload) {
  return post<ILease, IEndLeasePayload>(`/leases/${id}/end`, payload);
}

export function deleteLease(id: string) {
  return del<{ id: string }>(`/leases/${id}`);
}

export function createStay(payload: IStayPayload) {
  return post<IStay, IStayPayload>("/stays", payload);
}

export function updateStay(id: string, payload: IUpdateStayPayload) {
  return patch<IStay, IUpdateStayPayload>(`/stays/${id}`, payload);
}

export function deleteStay(id: string) {
  return del<{ id: string }>(`/stays/${id}`);
}
