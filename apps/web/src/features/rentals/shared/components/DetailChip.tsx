import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

interface IDetailChipProps {
  // A tel:, mailto: or map link; plain text without it.
  href?: string;
  children: ReactNode;
}

const CHIP_CLASSES =
  "inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full border bg-background/80 px-3 py-1 text-sm [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

/** One detail in a `DetailPageHeader`, inside a `<ul>`. */
export const DetailChip = ({ href, children }: IDetailChipProps) => {
  if (!href) {
    return (
      <li className="min-w-0">
        <span className={CHIP_CLASSES}>{children}</span>
      </li>
    );
  }

  return (
    <li className="min-w-0">
      <a
        href={href}
        className={cn(
          CHIP_CLASSES,
          "outline-none transition-colors hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50",
        )}
      >
        {children}
      </a>
    </li>
  );
};
