import type { IUnit } from "../types/property";

/** Counts for a property card: how many units are occupied or free. */
export function summarizeUnits(units: IUnit[]) {
  return {
    total: units.length,
    occupied: units.filter((unit) => unit.status === "OCCUPIED").length,
    vacant: units.filter((unit) => unit.status === "VACANT").length,
  };
}
