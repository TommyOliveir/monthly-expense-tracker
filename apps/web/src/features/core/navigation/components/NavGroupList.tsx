import { useId, useState } from "react";
import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import type {
  INavBadge,
  INavGroup,
  INavItem,
  NavBadges,
} from "../types/navigation";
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

interface INavItemLinkProps {
  item: INavItem;
  pathname: string;
  badge?: INavBadge;
  showHint?: boolean;
  onNavigate?: () => void;
}

interface INavMoreItemsProps {
  items: ReadonlyArray<INavItem>;
  pathname: string;
  badges: NavBadges;
  onNavigate?: () => void;
}

const ROW_CLASS =
  "flex min-h-10 w-full items-center gap-3 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50";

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
          ? `(${badge.count} due, some late)`
          : `(${badge.count} due)`}
      </span>
    </span>
  );
};

const NavItemLink = ({
  item,
  pathname,
  badge,
  showHint = false,
  onNavigate,
}: INavItemLinkProps) => {
  const isActive = isNavItemActive(pathname, item.href);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        ROW_CLASS,
        isActive && "bg-sidebar-accent text-sidebar-accent-foreground",
      )}
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      {showHint && item.hint ? (
        <span className="flex flex-col leading-tight">
          {item.label}
          <span className="text-xs font-normal text-muted-foreground">
            {item.hint}
          </span>
        </span>
      ) : (
        item.label
      )}
      {badge && <NavCountBadge badge={badge} />}
    </Link>
  );
};

/** The optional pages not used yet, behind a "More" the owner can open. */
const NavMoreItems = ({
  items,
  pathname,
  badges,
  onNavigate,
}: INavMoreItemsProps) => {
  const listId = useId();
  // Open on one of its pages, until the owner opens or closes it themselves.
  const hasActiveItem = items.some((item) =>
    isNavItemActive(pathname, item.href),
  );
  const [openChoice, setOpenChoice] = useState<boolean | null>(null);
  const isOpen = openChoice ?? hasActiveItem;

  return (
    <li>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setOpenChoice(!isOpen)}
        className={ROW_CLASS}
      >
        <ChevronRightIcon
          aria-hidden
          className={cn(
            "size-4 shrink-0 transition-transform",
            isOpen && "rotate-90",
          )}
        />
        More
      </button>
      {isOpen && (
        <ul id={listId} className="mt-0.5 flex flex-col gap-0.5 pl-3">
          {items.map((item) => (
            <li key={item.href}>
              <NavItemLink
                item={item}
                pathname={pathname}
                badge={badges[item.href]}
                showHint
                onNavigate={onNavigate}
              />
            </li>
          ))}
        </ul>
      )}
    </li>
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
            {group.items.map((item) => (
              <li key={item.href}>
                <NavItemLink
                  item={item}
                  pathname={pathname}
                  badge={badges[item.href]}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
            {group.moreItems && (
              <NavMoreItems
                items={group.moreItems}
                pathname={pathname}
                badges={badges}
                onNavigate={onNavigate}
              />
            )}
          </ul>
        </div>
      ))}
    </div>
  );
};
