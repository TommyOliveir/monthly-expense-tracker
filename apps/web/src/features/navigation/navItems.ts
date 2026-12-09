import { Building2Icon, ReceiptTextIcon } from "lucide-react";
import type { INavGroup } from "./types/navigation";

// Each service is listed once it ships: Dashboard, Tenants, Payments and
// Maintenance join "Rentals" in later phases.
export const NAV_GROUPS: ReadonlyArray<INavGroup> = [
  {
    label: "Rentals",
    items: [{ href: "/properties", label: "Properties", icon: Building2Icon }],
  },
  {
    label: "Personal",
    items: [{ href: "/tracker", label: "Expenses", icon: ReceiptTextIcon }],
  },
];
