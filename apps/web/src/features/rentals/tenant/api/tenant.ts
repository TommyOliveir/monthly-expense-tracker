import { del, get, patch, post } from "@/shared/api/client";
import type { TenantType } from "@/features/rentals/shared/types/booking";
import type {
  ICreateTenantPayload,
  IEmergencyContact,
  IEmergencyContactPayload,
  ITenant,
  ITenantDetail,
  ITenantListItem,
  ITenantPayload,
} from "../types/tenant";

/** Tenants or guests; everyone when no type is given. */
export function fetchTenants(type?: TenantType) {
  return get<ITenantListItem[]>(type ? `/tenants?type=${type}` : "/tenants");
}

export function fetchTenant(id: string) {
  return get<ITenantDetail>(`/tenants/${id}`);
}

export function createTenant(payload: ICreateTenantPayload) {
  return post<ITenant, ICreateTenantPayload>("/tenants", payload);
}

export function updateTenant(id: string, payload: ITenantPayload) {
  return patch<ITenant, ITenantPayload>(`/tenants/${id}`, payload);
}

export function deleteTenant(id: string) {
  return del<{ id: string }>(`/tenants/${id}`);
}

export function createEmergencyContact(
  tenantId: string,
  payload: IEmergencyContactPayload,
) {
  return post<IEmergencyContact, IEmergencyContactPayload>(
    `/tenants/${tenantId}/emergency-contacts`,
    payload,
  );
}

export function updateEmergencyContact(
  id: string,
  payload: IEmergencyContactPayload,
) {
  return patch<IEmergencyContact, IEmergencyContactPayload>(
    `/emergency-contacts/${id}`,
    payload,
  );
}

export function deleteEmergencyContact(id: string) {
  return del<{ id: string }>(`/emergency-contacts/${id}`);
}
