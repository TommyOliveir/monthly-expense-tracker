"use client";

import { usePathname } from "next/navigation";
import { APP_TAGLINE } from "@/shared/constants/appMetadata";
import { useNavBadges } from "../hooks/useNavBadges";
import { NAV_GROUPS } from "../navItems";
import { NavGroupList } from "./NavGroupList";

/** Desktop navigation for the app pages; phones use the sheet in the navbar. */
export const AppSidebar = () => {
  const pathname = usePathname();
  const badges = useNavBadges();

  return (
    <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-60 shrink-0 flex-col border-r bg-sidebar lg:flex">
      <nav aria-label="Main" className="flex-1 overflow-y-auto p-3">
        <NavGroupList groups={NAV_GROUPS} pathname={pathname} badges={badges} />
      </nav>
      <p className="shrink-0 border-t px-4 py-3 font-display text-xs leading-relaxed text-muted-foreground italic">
        {APP_TAGLINE}
      </p>
    </aside>
  );
};
