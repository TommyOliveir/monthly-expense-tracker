import type { ReactNode } from "react";
import { PencilIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

interface IDetailPageHeaderProps {
  // Tints the panel in the color of what the page is about
  // ("border-stay/25 bg-stay/8"), so it can't be mistaken for its list.
  panelClass: string;
  // What it is: "Guest", "Condo"… as a badge above the title.
  badge: ReactNode;
  title: string;
  // Chips (`DetailChip`) and notes under the title.
  children?: ReactNode;
  onEdit: () => void;
  onDelete: () => void;
}

/** The colored panel at the top of a property's, tenant's or guest's page. */
export const DetailPageHeader = ({
  panelClass,
  badge,
  title,
  children,
  onEdit,
  onDelete,
}: IDetailPageHeaderProps) => {
  return (
    <header
      className={cn(
        "flex flex-col gap-5 rounded-2xl border p-5 sm:flex-row sm:items-start sm:p-6",
        panelClass,
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col items-start gap-1.5">
          {badge}
          <h1 className="font-display text-3xl font-medium tracking-tight [overflow-wrap:anywhere] sm:text-4xl">
            {title}
          </h1>
        </div>
        {children}
      </div>

      <div className="flex gap-2">
        <Button
          variant="outline"
          className="h-10 bg-background px-4"
          onClick={onEdit}
        >
          <PencilIcon aria-hidden />
          Edit
        </Button>
        <Button
          variant="outline"
          className="h-10 bg-background px-4 text-destructive"
          onClick={onDelete}
        >
          <Trash2Icon aria-hidden />
          Delete
        </Button>
      </div>
    </header>
  );
};
