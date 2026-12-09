import Link from "next/link";
import { cn } from "@/shared/lib/utils";
import type { INavBadge, INavGroup, NavBadges } from "../types/navigation";
import { isNavItemActive } from "../utils/isNavItemActive";

interface INavGroupListProps {
  groups: ReadonlyArray<INavGroup>;
  pathname: string;
  badges?: NavBadges;
  onNavigate?: () => void;
}

interface INavCountBadgeProps {
  badge: INavBadge;
}

const NavCountBadge = ({ badge }: INavCountBadgeProps) => {
  return (
    <span
      className={cn(
        "ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums",
        badge.isUrgent
          ? "bg-destructive text-white"
          : "bg-mango/30 text-warning",
      )}
    >
      <span aria-hidden>{badge.count}</span>
      <span className="sr-only">
        {badge.isUrgent
          ? `(${badge.count} due, some overdue)`
          : `(${badge.count} due)`}
      </span>
    </span>
  );
};

/** The grouped links shared by the desktop sidebar and the mobile sheet. */
export const NavGroupList = ({
  groups,
  pathname,
  badges = {},
  onNavigate,
}: INavGroupListProps) => {
  return (
    <div className="flex flex-col gap-5">
      {groups.map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          <p className="px-3 text-[11px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
            {group.label}
          </p>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const isActive = isNavItemActive(pathname, item.href);
              const Icon = item.icon;
              const badge = badges[item.href];
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={onNavigate}
                    className={cn(
                      "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                      isActive &&
                        "bg-sidebar-accent text-sidebar-accent-foreground",
                    )}
                  >
                    <Icon aria-hidden className="size-4 shrink-0" />
                    {item.label}
                    {badge && <NavCountBadge badge={badge} />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
};
