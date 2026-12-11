import { cn } from "@/shared/lib/utils";
import type { CategoryTone } from "../types/category";
import { CATEGORY_TONE_CLASSES } from "../utils/categoryToneClasses";

interface ICategoryAvatarProps {
  name: string;
  tone: CategoryTone;
  className?: string;
}

export const CategoryAvatar = ({
  name,
  tone,
  className,
}: ICategoryAvatarProps) => {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-xl font-display text-sm font-semibold",
        CATEGORY_TONE_CLASSES[tone].soft,
        className,
      )}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
};
