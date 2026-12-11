import { del, get, patch, post } from "@/shared/api/client";
import type {
  IProperty,
  IPropertyPayload,
  IUnit,
  IUnitPayload,
} from "../types/property";

export function fetchProperties() {
  return get<IProperty[]>("/properties");
}

export function fetchProperty(id: string) {
  return get<IProperty>(`/properties/${id}`);
}

export function createProperty(payload: IPropertyPayload) {
  return post<IProperty, IPropertyPayload>("/properties", payload);
}

export function updateProperty(id: string, payload: IPropertyPayload) {
  return patch<IProperty, IPropertyPayload>(`/properties/${id}`, payload);
}

export function deleteProperty(id: string) {
  return del<{ id: string }>(`/properties/${id}`);
}

export function createUnit(propertyId: string, payload: IUnitPayload) {
  return post<IUnit, IUnitPayload>(`/properties/${propertyId}/units`, payload);
}

export function updateUnit(id: string, payload: IUnitPayload) {
  return patch<IUnit, IUnitPayload>(`/units/${id}`, payload);
}

export function deleteUnit(id: string) {
  return del<{ id: string }>(`/units/${id}`);
}
