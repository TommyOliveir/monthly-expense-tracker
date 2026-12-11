"use client";

import type { ComponentProps } from "react";
import {
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/shared/components/ui/dropdown-menu";
import type { CurrencyCode } from "../currencies";
import { CurrencyMenuItems } from "./CurrencyMenuItems";

interface ICurrencyMenuContentProps extends Pick<
  ComponentProps<typeof DropdownMenuContent>,
  "align" | "finalFocus"
> {
  value: CurrencyCode;
  onValueChange: (currency: CurrencyCode) => void;
}

export const CurrencyMenuContent = ({
  value,
  onValueChange,
  align = "end",
  finalFocus,
}: ICurrencyMenuContentProps) => {
  return (
    <DropdownMenuContent align={align} finalFocus={finalFocus} className="w-64">
      <DropdownMenuGroup>
        <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
          <span className="text-sm font-medium text-foreground">
            Display currency
          </span>
          <span className="text-xs font-normal text-muted-foreground">
            Changes how amounts are shown. Amounts aren&apos;t converted.
          </span>
        </DropdownMenuLabel>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <CurrencyMenuItems value={value} onValueChange={onValueChange} />
    </DropdownMenuContent>
  );
};
