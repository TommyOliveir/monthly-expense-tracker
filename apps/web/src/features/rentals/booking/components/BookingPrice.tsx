import { Button } from "@/shared/components/ui/button";
import { formatCurrency } from "@/shared/lib/format";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";

interface IBookingPriceProps {
  label: string;
  // "a month" or "a night".
  per: string;
  hasUnit: boolean;
  // The chosen unit's price; null when it has none yet.
  amount: number | null;
  // Opens the chosen unit's edit dialog, where its price is set.
  onEditUnit: () => void;
}

/** The rent or rate a booking takes from its unit, shown instead of typed. */
export const BookingPrice = ({
  label,
  per,
  hasUnit,
  amount,
  onEditUnit,
}: IBookingPriceProps) => {
  const editButton = (text: string) => (
    <Button
      type="button"
      variant="link"
      className="h-auto p-0 align-baseline text-sm whitespace-normal"
      onClick={onEditUnit}
    >
      {text}
    </Button>
  );

  const renderPrice = () => {
    if (!hasUnit) {
      return (
        <p className="text-sm text-muted-foreground">
          Shows once you choose a unit.
        </p>
      );
    }
    if (amount === null) {
      return (
        <div className="flex flex-col gap-1 text-sm">
          <p role="alert" className="text-destructive">
            This unit has no {label.toLowerCase()} yet.
          </p>
          <p className="text-muted-foreground">
            To set the price, {editButton("edit the unit")}.
          </p>
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-1 text-sm">
        <p>
          <span className="font-medium tabular-nums">
            {formatCurrency(amount, RENT_CURRENCY)}
          </span>{" "}
          {per}
        </p>
        <p className="text-muted-foreground">
          To change the price, {editButton("edit the unit")}.
        </p>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{label}</p>
      {renderPrice()}
    </div>
  );
};
