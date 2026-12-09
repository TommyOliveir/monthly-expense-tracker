"use client";

import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@/shared/components/ui/native-select";
import { useProperties } from "@/features/property/hooks/useProperties";
import type { IUnit } from "@/features/property/types/property";

interface IUnitSelectProps {
  id: string;
  value: string;
  invalid?: boolean;
  onChange: (unit: IUnit | undefined) => void;
}

/** Every unit of every property, grouped by property. */
export const UnitSelect = ({
  id,
  value,
  invalid,
  onChange,
}: IUnitSelectProps) => {
  const { properties, isPropertiesLoading } = useProperties();

  const handleChange = (unitId: string) => {
    const unit = properties
      .flatMap((property) => property.units)
      .find((candidate) => candidate.id === unitId);
    onChange(unit);
  };

  return (
    <NativeSelect
      id={id}
      className="w-full [&_select]:h-10"
      value={value}
      disabled={isPropertiesLoading}
      aria-invalid={invalid ? true : undefined}
      onChange={(event) => handleChange(event.target.value)}
    >
      <NativeSelectOption value="" disabled>
        {isPropertiesLoading ? "Loading units…" : "Choose a unit"}
      </NativeSelectOption>
      {properties
        .filter((property) => property.units.length > 0)
        .map((property) => (
          <NativeSelectOptGroup key={property.id} label={property.name}>
            {property.units.map((unit) => (
              <NativeSelectOption key={unit.id} value={unit.id}>
                Unit {unit.label}
              </NativeSelectOption>
            ))}
          </NativeSelectOptGroup>
        ))}
    </NativeSelect>
  );
};
