import Link from "next/link";
import { cn } from "@/shared/lib/utils";

interface IPersonNameProps {
  name: string;
  // Makes the name a link (their page); leave out inside dialogs and rows
  // that are links already.
  href?: string;
}

// Small, bold and in the person colour: tenants and guests look the same,
// and apart from the lease slate, the stay violet and the dark unit names.
const NAME_CLASS = "text-sm font-semibold text-person";

/** A tenant or guest as every rentals screen shows them. */
export const PersonName = ({ name, href }: IPersonNameProps) => {
  if (!href) return <span className={NAME_CLASS}>{name}</span>;
  return (
    <Link
      href={href}
      className={cn(NAME_CLASS, "underline-offset-4 hover:underline")}
    >
      {name}
    </Link>
  );
};
