import {
  Building2Icon,
  ReceiptTextIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react";
import type { INavGroup } from "./types/navigation";

// Each service is listed once it ships: Dashboard and Maintenance join
// "Rentals" in later phases.
export const NAV_GROUPS: ReadonlyArray<INavGroup> = [
  {
    label: "Rentals",
    items: [
      { href: "/properties", label: "Properties", icon: Building2Icon },
      { href: "/tenants", label: "Tenants", icon: UsersIcon },
      { href: "/payments", label: "Payments", icon: WalletIcon },
    ],
  },
  {
    label: "Personal",
    items: [{ href: "/tracker", label: "Expenses", icon: ReceiptTextIcon }],
  },
];
