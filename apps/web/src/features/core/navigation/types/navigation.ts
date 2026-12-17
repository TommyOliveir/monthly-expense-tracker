import type { LucideIcon } from "lucide-react";

// Pages a new owner may not need yet. They wait under "More" in the menu
// until the owner's data shows they are used.
export type OptionalFeature = "guests" | "utilities" | "maintenance";

export type FeaturesInUse = Record<OptionalFeature, boolean>;

export interface INavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  feature?: OptionalFeature;
  // What the page is for, shown under its name in "More".
  hint?: string;
}

// A count next to a nav item, e.g. charges due on Payments.
export interface INavBadge {
  count: number;
  // Something is overdue, so the badge stands out.
  isUrgent: boolean;
}

// Badges by nav item href.
export type NavBadges = Partial<Record<string, INavBadge>>;

export interface INavGroup {
  label: string;
  items: ReadonlyArray<INavItem>;
  // Optional pages not used yet, behind a closed "More".
  moreItems?: ReadonlyArray<INavItem>;
}
