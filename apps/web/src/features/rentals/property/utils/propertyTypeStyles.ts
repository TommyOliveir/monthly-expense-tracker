import {
  BuildingComplexIcon,
  BuildingIcon,
  DoorOpenIcon,
  HouseIcon,
  type LucideIcon,
} from "lucide-react";
import type { PropertyType } from "../types/property";

interface IPropertyTypeStyle {
  Icon: LucideIcon;
  // Tinted background and text in the type's color (badge, card icon).
  toneClass: string;
  // The lighter panel at the top of a property's page.
  panelClass: string;
}

// House and Room are close in color to Vacant and Short stay (see globals.css),
// so the icon tells the types apart; status badges have no icon.
export const PROPERTY_TYPE_STYLES: Record<PropertyType, IPropertyTypeStyle> = {
  CONDO: {
    Icon: BuildingIcon,
    toneClass: "bg-condo/12 text-condo",
    panelClass: "border-condo/25 bg-condo/8",
  },
  APARTMENT: {
    Icon: BuildingComplexIcon,
    toneClass: "bg-apartment/12 text-apartment",
    panelClass: "border-apartment/25 bg-apartment/8",
  },
  HOUSE: {
    Icon: HouseIcon,
    toneClass: "bg-house/12 text-house",
    panelClass: "border-house/25 bg-house/8",
  },
  ROOM: {
    Icon: DoorOpenIcon,
    toneClass: "bg-room/12 text-room",
    panelClass: "border-room/25 bg-room/8",
  },
};
