import type { LucideIcon } from "lucide-react";

interface INavItem {
  href: string;
  label: string;
  icon: LucideIcon;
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
}
