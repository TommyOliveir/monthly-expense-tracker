import Link from "next/link";
import { cn } from "@/shared/lib/utils";

interface IUnitNameProps {
  label: string;
  // Shown after the unit in grey; leave out under a heading that names it.
  propertyName?: string;
  // Makes the unit a link (its property's page); leave out inside dialogs.
  href?: string;
  // "title" where the unit is what each row is about (Utilities): the unit
  // grows a size; the property stays small.
  variant?: "inline" | "title";
}

/**
 * A unit as every rentals screen shows it: "Unit 12B" small, bold and in the
 * text colour, then "· Lafayette Park Square" small and grey. The same size
 * everywhere, so names look alike on every page.
 */
export const UnitName = ({
  label,
  propertyName,
  href,
  variant = "inline",
}: IUnitNameProps) => {
  const unitClass = cn(
    "font-semibold text-foreground",
    variant === "title" ? "text-lg" : "text-sm",
  );
  return (
    <span>
      {href ? (
        <Link
          href={href}
          className={cn(unitClass, "underline-offset-4 hover:underline")}
        >
          Unit {label}
        </Link>
      ) : (
        <span className={unitClass}>Unit {label}</span>
      )}
      {propertyName && (
        <span className="text-sm font-normal text-muted-foreground">
          {" "}
          · {propertyName}
        </span>
      )}
    </span>
  );
};
