import type { LucideIcon } from "lucide-react";

interface INavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface INavGroup {
  label: string;
  items: ReadonlyArray<INavItem>;
}
