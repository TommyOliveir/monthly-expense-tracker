import type { IProperty } from "@/features/rentals/property/types/property";
import type { FeaturesInUse, INavGroup } from "../types/navigation";

interface IFeatureUsageSources {
  properties: IProperty[];
  guestCount: number;
  repairCount: number;
}

/** Which optional pages the owner's data shows they use. */
export function getFeaturesInUse({
  properties,
  guestCount,
  repairCount,
}: IFeatureUsageSources): FeaturesInUse {
  const units = properties.flatMap((property) => property.units);
  return {
    utilities: units.some(
      (unit) => unit.hasElectricMeter || unit.hasWaterMeter || unit.hasInternet,
    ),
    guests:
      guestCount > 0 ||
      units.some(
        (unit) =>
          unit.defaultNightlyRate !== null ||
          unit.currentBooking?.kind === "STAY" ||
          unit.nextBooking?.kind === "STAY",
      ),
    maintenance: repairCount > 0 || units.some((unit) => unit.openRepairs > 0),
  };
}

/** The menu with each optional page not used yet moved under "More". */
export function splitNavGroups(
  groups: ReadonlyArray<INavGroup>,
  featuresInUse: FeaturesInUse,
): INavGroup[] {
  return groups.map((group) => {
    const isShown = (item: INavGroup["items"][number]) =>
      !item.feature || featuresInUse[item.feature];
    const moreItems = group.items.filter((item) => !isShown(item));
    return {
      label: group.label,
      items: group.items.filter(isShown),
      ...(moreItems.length > 0 && { moreItems }),
    };
  });
}
