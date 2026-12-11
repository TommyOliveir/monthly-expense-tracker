import type {
  MaintenancePriority,
  MaintenanceStatus,
  MaintenanceTrade,
} from "../types/maintenance";

export const TRADE_LABELS: Record<MaintenanceTrade, string> = {
  PLUMBER: "Plumber",
  ELECTRICIAN: "Electrician",
  AIRCON: "Aircon technician",
  CARPENTER: "Carpenter",
  PAINTER: "Painter",
  GENERAL: "Handyman",
  OTHER: "Other",
};

export const STATUS_LABELS: Record<MaintenanceStatus, string> = {
  OPEN: "New",
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In progress",
  DONE: "Done",
  CANCELLED: "Cancelled",
};

export const PRIORITY_LABELS: Record<MaintenancePriority, string> = {
  LOW: "Low",
  NORMAL: "Normal",
  URGENT: "Urgent",
};

export const MAINTENANCE_TRADES = Object.keys(
  TRADE_LABELS,
) as MaintenanceTrade[];

export const MAINTENANCE_PRIORITIES = Object.keys(
  PRIORITY_LABELS,
) as MaintenancePriority[];
