import type { MeterUtility } from "../types/utility";

export const UTILITY_LABELS: Record<MeterUtility, string> = {
  ELECTRICITY: "Electricity",
  WATER: "Water",
};

export const USAGE_UNITS: Record<MeterUtility, string> = {
  ELECTRICITY: "kWh",
  WATER: "m³",
};
