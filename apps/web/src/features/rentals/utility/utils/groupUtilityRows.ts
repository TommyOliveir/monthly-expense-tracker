import type {
  IInternetRow,
  IMeterRow,
  IPropertyUtilities,
  IUnitUtilities,
  IUtilityLease,
} from "../types/utility";

const METER_ORDER = { ELECTRICITY: 0, WATER: 1 };

function compareNames(left: string, right: string) {
  return left.localeCompare(right);
}

// The lease all lines share, or undefined when they bill different tenants.
function findSharedLease(unit: IUnitUtilities) {
  const leases: (IUtilityLease | null)[] = unit.meters.map((row) => row.lease);
  if (unit.internet) leases.push(unit.internet.lease);
  const [first] = leases;
  const isShared = leases.every(
    (lease) => (lease?.id ?? null) === (first?.id ?? null),
  );
  return isShared ? first : undefined;
}

function countEntered(unit: IUnitUtilities) {
  const metersEntered = unit.meters.filter((row) => row.reading).length;
  return metersEntered + (unit.internet?.entry ? 1 : 0);
}

/**
 * The month's meter and internet rows as one card per unit, grouped by
 * property: properties by name, units by label.
 */
export function groupUtilityRowsByUnit(
  meterRows: IMeterRow[],
  internetRows: IInternetRow[],
) {
  const units = new Map<string, IUnitUtilities>();
  const getUnit = (row: IMeterRow | IInternetRow) => {
    const existing = units.get(row.unit.id);
    if (existing) return existing;
    const created: IUnitUtilities = {
      unit: row.unit,
      lease: undefined,
      meters: [],
      internet: null,
    };
    units.set(row.unit.id, created);
    return created;
  };
  for (const row of meterRows) getUnit(row).meters.push(row);
  for (const row of internetRows) getUnit(row).internet = row;

  const sortedUnits = [...units.values()].sort(
    (left, right) =>
      compareNames(left.unit.property.name, right.unit.property.name) ||
      compareNames(left.unit.label, right.unit.label),
  );

  const properties: IPropertyUtilities[] = [];
  for (const unit of sortedUnits) {
    unit.meters.sort(
      (left, right) => METER_ORDER[left.utility] - METER_ORDER[right.utility],
    );
    unit.lease = findSharedLease(unit);
    let property = properties.find(
      (candidate) => candidate.property.id === unit.unit.property.id,
    );
    if (!property) {
      property = {
        property: unit.unit.property,
        units: [],
        enteredCount: 0,
        totalCount: 0,
      };
      properties.push(property);
    }
    property.units.push(unit);
    property.enteredCount += countEntered(unit);
    property.totalCount += unit.meters.length + (unit.internet ? 1 : 0);
  }
  return properties;
}
