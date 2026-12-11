import { del, get, patch, post } from "@/shared/api/client";
import type {
  IBillMaintenancePayload,
  IMaintenancePerson,
  IMaintenancePersonPayload,
  IMaintenanceRequest,
  IMaintenanceRequestPayload,
  IMaintenanceStatusPayload,
  IUpdateMaintenancePersonPayload,
  IUpdateMaintenanceRequestPayload,
} from "../types/maintenance";

// Newest report first.
export function fetchMaintenanceRequests() {
  return get<IMaintenanceRequest[]>("/maintenance-requests");
}

export function createMaintenanceRequest(payload: IMaintenanceRequestPayload) {
  return post<IMaintenanceRequest, IMaintenanceRequestPayload>(
    "/maintenance-requests",
    payload,
  );
}

export function updateMaintenanceRequest(
  id: string,
  payload: IUpdateMaintenanceRequestPayload,
) {
  return patch<IMaintenanceRequest, IUpdateMaintenanceRequestPayload>(
    `/maintenance-requests/${id}`,
    payload,
  );
}

export function setMaintenanceStatus(
  id: string,
  payload: IMaintenanceStatusPayload,
) {
  return patch<IMaintenanceRequest, IMaintenanceStatusPayload>(
    `/maintenance-requests/${id}/status`,
    payload,
  );
}

// Adds the repair as a bill on the tenant's lease or stay.
export function billMaintenanceRequest(
  id: string,
  payload: IBillMaintenancePayload,
) {
  return post<IMaintenanceRequest, IBillMaintenancePayload>(
    `/maintenance-requests/${id}/bill`,
    payload,
  );
}

export function deleteMaintenanceRequest(id: string) {
  return del<{ id: string }>(`/maintenance-requests/${id}`);
}

// Active people first, then by name.
export function fetchMaintenancePeople() {
  return get<IMaintenancePerson[]>("/maintenance-people");
}

export function createMaintenancePerson(payload: IMaintenancePersonPayload) {
  return post<IMaintenancePerson, IMaintenancePersonPayload>(
    "/maintenance-people",
    payload,
  );
}

export function updateMaintenancePerson(
  id: string,
  payload: IUpdateMaintenancePersonPayload,
) {
  return patch<IMaintenancePerson, IUpdateMaintenancePersonPayload>(
    `/maintenance-people/${id}`,
    payload,
  );
}

export function deleteMaintenancePerson(id: string) {
  return del<{ id: string }>(`/maintenance-people/${id}`);
}
