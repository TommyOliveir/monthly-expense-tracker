import { Badge } from "@/shared/components/ui/badge";
import { cn } from "@/shared/lib/utils";
import type { PropertyType } from "../types/property";
import { PROPERTY_TYPE_LABELS } from "../utils/propertyLabels";
import { PROPERTY_TYPE_STYLES } from "../utils/propertyTypeStyles";

interface IPropertyTypeBadgeProps {
  type: PropertyType;
  // Off where the type's icon is already shown next to the badge (PropertyCard).
  showIcon?: boolean;
}

export const PropertyTypeBadge = ({
  type,
  showIcon = true,
}: IPropertyTypeBadgeProps) => {
  const { Icon, toneClass } = PROPERTY_TYPE_STYLES[type];

  return (
    <Badge variant="secondary" className={cn(toneClass)}>
      {showIcon && <Icon aria-hidden data-icon="inline-start" />}
      {PROPERTY_TYPE_LABELS[type]}
    </Badge>
  );
};
