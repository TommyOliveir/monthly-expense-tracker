"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { InfoIcon, LogOutIcon } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { APP_NAME } from "@/shared/constants/appMetadata";
import { cn } from "@/shared/lib/utils";
import { useAuth } from "@/features/core/auth/AuthProvider";
import { useLogout } from "@/features/core/auth/hooks/useLogout";
import { getLoginHref } from "@/features/core/auth/utils/returnPath";
import { useNavBadges } from "../hooks/useNavBadges";
import { useNavGroups } from "../hooks/useNavGroups";
import { NAV_GROUPS } from "../navItems";
import { isNavItemActive } from "../utils/isNavItemActive";
import { MobileNavMenu } from "./MobileNavMenu";

export const Navbar = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const badges = useNavBadges();
  const groups = useNavGroups();
  const { logout, isLoggingOut } = useLogout();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = () => {
    logout(undefined, {
      onSuccess: () => {
        toast.success("Logged out successfully");
        router.push("/login");
      },
      onError: (error) => {
        // Tokens are already cleared locally, so the user is logged out either way.
        toast.error("Could not reach server, but logged out locally.");
        console.error("Logout server error:", error);
        router.push("/login");
      },
    });
  };

  const displayName = user?.name || user?.email || "Account";
  // App pages show the sidebar on desktop, so the menu button is only needed
  // there on smaller screens. Elsewhere (home, about) it stays visible.
  // Every page counts, those under "More" included.
  const hasSidebar = NAV_GROUPS.some((group) =>
    group.items.some((item) => isNavItemActive(pathname, item.href)),
  );
  // From an app page, signing in comes back to it; from the home or about
  // page it opens the start page.
  const loginHref = hasSidebar ? getLoginHref(pathname) : "/login?mode=login";
  const registerHref = hasSidebar
    ? getLoginHref(pathname, "register")
    : "/login?mode=register";

  return (
    <nav className="sticky top-0 z-40 w-full border-b bg-background/85 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span aria-hidden className="size-2.5 rounded-full bg-brand" />
          {/* Not in capitals, so "Ko" still reads as its own word. */}
          <span className="font-display text-lg font-semibold tracking-tight">
            {APP_NAME}
          </span>
        </Link>

        {/* Hide auth actions until the stored session is hydrated to avoid a flash */}
        {!isLoading && (
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <MobileNavMenu
                  groups={groups}
                  pathname={pathname}
                  badges={badges}
                  triggerClassName={hasSidebar ? "lg:hidden" : undefined}
                  displayName={displayName}
                  email={user?.email}
                  onLogout={handleLogout}
                  isLoggingOut={isLoggingOut}
                />
                <div className="hidden lg:flex">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="ghost"
                          className="size-10 rounded-full bg-brand/15 p-0 font-semibold text-brand-foreground hover:bg-brand/25"
                          aria-label={`Account menu for ${displayName}`}
                        />
                      }
                    >
                      {displayName.charAt(0).toUpperCase()}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-60">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
                          <span className="truncate text-sm font-medium text-foreground">
                            {displayName}
                          </span>
                          {user?.email && user.name && (
                            <span className="truncate text-xs font-normal text-muted-foreground">
                              {user.email}
                            </span>
                          )}
                        </DropdownMenuLabel>
                      </DropdownMenuGroup>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="h-9"
                        render={<Link href="/about" />}
                      >
                        <InfoIcon aria-hidden />
                        About {APP_NAME}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        className="h-9"
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                      >
                        <LogOutIcon aria-hidden />
                        {isLoggingOut ? "Logging out…" : "Log out"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </>
            ) : (
              <>
                <Link
                  href={loginHref}
                  className={cn(
                    buttonVariants({ variant: "ghost" }),
                    "h-10 px-4",
                  )}
                >
                  Log in
                </Link>
                <Link
                  href={registerHref}
                  className={cn(buttonVariants(), "h-10 px-4")}
                >
                  Register
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};
