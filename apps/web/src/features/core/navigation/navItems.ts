import {
  Building2Icon,
  LayoutDashboardIcon,
  LuggageIcon,
  ReceiptTextIcon,
  UsersIcon,
  WalletIcon,
  WrenchIcon,
  ZapIcon,
} from "lucide-react";
import type { INavGroup } from "./types/navigation";

// Every page, optional ones included. `useNavGroups` moves the optional pages
// the owner doesn't use yet under "More".
export const NAV_GROUPS: ReadonlyArray<INavGroup> = [
  {
    label: "Rentals",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboardIcon },
      { href: "/properties", label: "Properties", icon: Building2Icon },
      { href: "/tenants", label: "Tenants", icon: UsersIcon },
      {
        href: "/guests",
        label: "Guests",
        icon: LuggageIcon,
        feature: "guests",
        hint: "Short stays",
      },
      { href: "/payments", label: "Payments", icon: WalletIcon },
      {
        href: "/utilities",
        label: "Utilities",
        icon: ZapIcon,
        feature: "utilities",
        hint: "Sub-meters and internet",
      },
      {
        href: "/maintenance",
        label: "Maintenance",
        icon: WrenchIcon,
        feature: "maintenance",
        hint: "Repairs",
      },
    ],
  },
  {
    label: "Personal",
    items: [{ href: "/tracker", label: "Expenses", icon: ReceiptTextIcon }],
  },
];
