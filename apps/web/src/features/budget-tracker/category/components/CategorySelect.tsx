import {
  NativeSelect,
  NativeSelectOption,
} from "@/shared/components/ui/native-select";
import type { ICategory } from "../types/category";

interface ICategorySelectProps {
  id: string;
  categories: ICategory[];
  value: string;
  onValueChange: (categoryId: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

export const CategorySelect = ({
  id,
  categories,
  value,
  onValueChange,
  disabled,
  invalid,
  describedBy,
}: ICategorySelectProps) => {
  return (
    <NativeSelect
      id={id}
      value={value}
      onChange={(event) => onValueChange(event.target.value)}
      disabled={disabled}
      aria-invalid={invalid ? true : undefined}
      aria-describedby={describedBy}
      className="w-full *:data-[slot=native-select]:h-11 *:data-[slot=native-select]:text-base sm:*:data-[slot=native-select]:text-sm"
    >
      <NativeSelectOption value="" disabled>
        Choose a category
      </NativeSelectOption>
      {categories.map((category) => (
        <NativeSelectOption key={category.id} value={category.id}>
          {category.name}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
};
