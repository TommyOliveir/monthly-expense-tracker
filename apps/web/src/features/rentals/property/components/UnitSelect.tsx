"use client";

import { Fragment } from "react";
import Link from "next/link";
import { FieldDescription } from "@/shared/components/ui/field";
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@/shared/components/ui/native-select";
import type { IProperty, IUnit } from "../types/property";
import { useProperties } from "../hooks/useProperties";

interface IUnitSelectProps {
  id: string;
  value: string;
  invalid?: boolean;
  onChange: (unit: IUnit | undefined) => void;
}

interface IMissingUnitsNoteProps {
  id: string;
  hasProperties: boolean;
  propertiesWithoutUnits: IProperty[];
}

const LINK_CLASS_NAME =
  "font-medium text-foreground underline underline-offset-4";

// Bookings and repairs belong to a unit, so a property without units can't be
// picked; say so instead of leaving it out silently.
const MissingUnitsNote = ({
  id,
  hasProperties,
  propertiesWithoutUnits,
}: IMissingUnitsNoteProps) => {
  if (!hasProperties) {
    return (
      <FieldDescription id={id}>
        No properties yet.{" "}
        <Link href="/properties" className={LINK_CLASS_NAME}>
          Add a property
        </Link>
        , then add its units.
      </FieldDescription>
    );
  }

  return (
    <FieldDescription id={id}>
      No units yet in{" "}
      {propertiesWithoutUnits.map((property, index) => (
        <Fragment key={property.id}>
          {index > 0 && ", "}
          <Link href={`/properties/${property.id}`} className={LINK_CLASS_NAME}>
            {property.name}
          </Link>
        </Fragment>
      ))}
      . Open the property and add a unit (a room, a condo unit or the whole
      house) to pick it here.
    </FieldDescription>
  );
};

/** Every unit of every property, grouped by property. */
export const UnitSelect = ({
  id,
  value,
  invalid,
  onChange,
}: IUnitSelectProps) => {
  const { properties, isPropertiesLoading } = useProperties();
  const noteId = `${id}-units-note`;
  const propertiesWithoutUnits = properties.filter(
    (property) => property.units.length === 0,
  );
  const showsNote =
    !isPropertiesLoading &&
    (properties.length === 0 || propertiesWithoutUnits.length > 0);

  const handleChange = (unitId: string) => {
    const unit = properties
      .flatMap((property) => property.units)
      .find((candidate) => candidate.id === unitId);
    onChange(unit);
  };

  return (
    <>
      <NativeSelect
        id={id}
        className="w-full [&_select]:h-10"
        value={value}
        disabled={isPropertiesLoading}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={showsNote ? noteId : undefined}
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
      {showsNote && (
        <MissingUnitsNote
          id={noteId}
          hasProperties={properties.length > 0}
          propertiesWithoutUnits={propertiesWithoutUnits}
        />
      )}
    </>
  );
};
