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

export const NAV_GROUPS: ReadonlyArray<INavGroup> = [
  {
    label: "Rentals",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboardIcon },
      { href: "/properties", label: "Properties", icon: Building2Icon },
      { href: "/tenants", label: "Tenants", icon: UsersIcon },
      { href: "/guests", label: "Guests", icon: LuggageIcon },
      { href: "/payments", label: "Payments", icon: WalletIcon },
      { href: "/utilities", label: "Utilities", icon: ZapIcon },
      { href: "/maintenance", label: "Maintenance", icon: WrenchIcon },
    ],
  },
  {
    label: "Personal",
    items: [{ href: "/tracker", label: "Expenses", icon: ReceiptTextIcon }],
  },
];
