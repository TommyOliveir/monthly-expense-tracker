"use client";

import { usePathname } from "next/navigation";
import { useNavBadges } from "../hooks/useNavBadges";
import { NAV_GROUPS } from "../navItems";
import { NavGroupList } from "./NavGroupList";

/** Desktop navigation for the app pages; phones use the sheet in the navbar. */
export const AppSidebar = () => {
  const pathname = usePathname();
  const badges = useNavBadges();

  return (
    <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-60 shrink-0 flex-col border-r bg-sidebar lg:flex">
      <div aria-hidden className="h-10 shrink-0 bg-brand bg-capiz opacity-15" />
      <nav aria-label="Main" className="flex-1 overflow-y-auto p-3">
        <NavGroupList groups={NAV_GROUPS} pathname={pathname} badges={badges} />
      </nav>
    </aside>
  );
};
