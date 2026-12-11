"use client";

import { useState } from "react";
import Link from "next/link";
import { InfoIcon, LogOutIcon, MenuIcon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { APP_NAME } from "@/shared/constants/appMetadata";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/shared/components/ui/sheet";
import { cn } from "@/shared/lib/utils";
import type { INavGroup, NavBadges } from "../types/navigation";
import { isNavItemActive } from "../utils/isNavItemActive";
import { NavGroupList } from "./NavGroupList";

interface IMobileNavMenuProps {
  groups: ReadonlyArray<INavGroup>;
  pathname: string;
  badges?: NavBadges;
  // Where the trigger shows, e.g. "lg:hidden" next to the desktop sidebar.
  triggerClassName?: string;
  displayName: string;
  email?: string;
  onLogout: () => void;
  isLoggingOut: boolean;
}

export const MobileNavMenu = ({
  groups,
  pathname,
  badges,
  triggerClassName,
  displayName,
  email,
  onLogout,
  isLoggingOut,
}: IMobileNavMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const closeMenu = () => setIsOpen(false);

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            className={cn("size-10 p-0", triggerClassName)}
            aria-label="Open menu"
          />
        }
      >
        <MenuIcon aria-hidden className="size-5" />
      </SheetTrigger>

      <SheetContent side="right" className="w-4/5 max-w-xs gap-0">
        <SheetHeader className="border-b pr-12">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex items-center gap-3">
            <span
              aria-hidden
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/15 font-semibold text-brand-foreground"
            >
              {displayName.charAt(0).toUpperCase()}
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium text-foreground">
                {displayName}
              </span>
              {email && email !== displayName && (
                <SheetDescription className="truncate text-xs">
                  {email}
                </SheetDescription>
              )}
            </div>
          </div>
        </SheetHeader>

        <nav aria-label="Main" className="flex-1 overflow-y-auto p-3">
          <NavGroupList
            groups={groups}
            pathname={pathname}
            badges={badges}
            onNavigate={closeMenu}
          />
        </nav>

        <SheetFooter className="gap-1 border-t">
          <Link
            href="/about"
            aria-current={
              isNavItemActive(pathname, "/about") ? "page" : undefined
            }
            onClick={closeMenu}
            className="flex h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <InfoIcon aria-hidden className="size-4" />
            About {APP_NAME}
          </Link>
          <Button
            variant="destructive"
            className="h-11 w-full justify-start"
            onClick={onLogout}
            disabled={isLoggingOut}
          >
            <LogOutIcon aria-hidden />
            {isLoggingOut ? "Logging out…" : "Log out"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
