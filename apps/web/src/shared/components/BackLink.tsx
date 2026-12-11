import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

interface IBackLinkProps {
  href: string;
  label: string;
}

/** A pill that leads back to the list a detail page belongs to. */
export const BackLink = ({ href, label }: IBackLinkProps) => {
  return (
    <Link
      href={href}
      className="group inline-flex h-10 w-fit items-center gap-2.5 rounded-full border border-brand/30 bg-brand/12 py-1 pr-4 pl-1 text-sm font-medium text-brand-foreground shadow-xs outline-none transition-colors hover:border-brand/50 hover:bg-brand/20 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex size-8 items-center justify-center rounded-full bg-brand text-primary-foreground transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none">
        <ArrowLeftIcon aria-hidden className="size-4" />
      </span>
      {label}
    </Link>
  );
};
