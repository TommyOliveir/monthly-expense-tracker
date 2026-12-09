import {
  Building2Icon,
  ReceiptTextIcon,
  UsersIcon,
  WalletIcon,
  WrenchIcon,
} from "lucide-react";
import type { INavGroup } from "./types/navigation";

// Each service is listed once it ships: Dashboard joins "Rentals" in a later
// phase.
export const NAV_GROUPS: ReadonlyArray<INavGroup> = [
  {
    label: "Rentals",
    items: [
      { href: "/properties", label: "Properties", icon: Building2Icon },
      { href: "/tenants", label: "Tenants", icon: UsersIcon },
      { href: "/payments", label: "Payments", icon: WalletIcon },
      { href: "/maintenance", label: "Maintenance", icon: WrenchIcon },
    ],
  },
  {
    label: "Personal",
    items: [{ href: "/tracker", label: "Expenses", icon: ReceiptTextIcon }],
  },
];
