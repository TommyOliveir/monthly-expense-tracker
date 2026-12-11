import type { IProperty } from "../types/property";
import { PropertyCard } from "./PropertyCard";

interface IPropertyListProps {
  properties: IProperty[];
}

export const PropertyList = ({ properties }: IPropertyListProps) => {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {properties.map((property) => (
        <li key={property.id} className="flex">
          <PropertyCard property={property} />
        </li>
      ))}
    </ul>
  );
};
