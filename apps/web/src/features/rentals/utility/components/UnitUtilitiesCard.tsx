import {
  DropletIcon,
  GaugeIcon,
  ReceiptTextIcon,
  WifiIcon,
  ZapIcon,
} from "lucide-react";
import { UnitName } from "@/features/rentals/shared/components/UnitName";
import { PersonName } from "@/features/rentals/shared/components/PersonName";
import { getPersonHref } from "@/features/rentals/shared/lib/personHref";
import type { IInternetRow, IMeterRow, IUnitUtilities } from "../types/utility";
import { describeReading, describeUnbilled } from "../utils/describeMeterRow";
import { describeInternetUnbilled } from "../utils/internetBillForm";
import { UTILITY_LABELS } from "../utils/utilityLabels";
import { describeLeaseEnded } from "../utils/utilityLease";
import { UtilityLine } from "./UtilityLine";

interface IUnitUtilitiesCardProps {
  unitUtilities: IUnitUtilities;
  onEnterReading: (row: IMeterRow) => void;
  onDeleteReading: (row: IMeterRow) => void;
  onEnterBill: (row: IInternetRow) => void;
  onDeleteBill: (row: IInternetRow) => void;
}

const UTILITY_ICONS = { ELECTRICITY: ZapIcon, WATER: DropletIcon };

/** One unit on the Utilities page: its tenant once, then each utility. */
export const UnitUtilitiesCard = ({
  unitUtilities,
  onEnterReading,
  onDeleteReading,
  onEnterBill,
  onDeleteBill,
}: IUnitUtilitiesCardProps) => {
  const { unit, lease, meters, internet } = unitUtilities;
  // Undefined: the lines bill different tenants, so each names its own.
  const showLeasePerLine = lease === undefined;
  const leaseEnded = lease ? describeLeaseEnded(lease) : null;

  return (
    <article
      aria-label={`Unit ${unit.label}`}
      className="rounded-xl border bg-card"
    >
      <header className="flex flex-wrap items-baseline gap-x-2 gap-y-1 border-b px-4 py-3">
        {/* The property is the heading above the cards. */}
        <UnitName
          label={unit.label}
          href={`/properties/${unit.property.id}`}
          variant="title"
        />
        {!showLeasePerLine && (
          <span className="text-sm text-muted-foreground">
            ·{" "}
            {lease ? (
              <PersonName
                name={lease.tenant.fullName}
                href={getPersonHref("TENANT", lease.tenant.id)}
              />
            ) : (
              "No lease on this unit"
            )}
            {leaseEnded && ` · ${leaseEnded}`}
          </span>
        )}
      </header>
      <ul className="divide-y px-4">
        {meters.map((row) => (
          <UtilityLine
            key={row.utility}
            Icon={UTILITY_ICONS[row.utility]}
            label={UTILITY_LABELS[row.utility]}
            entryName="reading"
            itemName={`${UTILITY_LABELS[row.utility]}, unit ${unit.label}`}
            enterLabel="Enter reading"
            EnterIcon={GaugeIcon}
            isEntered={row.reading !== null}
            amount={row.reading ? row.reading.amount : null}
            detail={
              row.reading ? describeReading(row.utility, row.reading) : null
            }
            note={describeUnbilled(row)}
            bill={row.bill}
            showLease={showLeasePerLine}
            lease={row.lease}
            onEnter={() => onEnterReading(row)}
            onDelete={() => onDeleteReading(row)}
          />
        ))}
        {internet && (
          <UtilityLine
            Icon={WifiIcon}
            label="Internet"
            entryName="bill"
            itemName={`internet, unit ${unit.label}`}
            enterLabel="Enter bill"
            EnterIcon={ReceiptTextIcon}
            isEntered={internet.entry !== null}
            amount={internet.entry ? internet.entry.amount : null}
            detail={null}
            note={describeInternetUnbilled(internet)}
            bill={internet.bill}
            showLease={showLeasePerLine}
            lease={internet.lease}
            onEnter={() => onEnterBill(internet)}
            onDelete={() => onDeleteBill(internet)}
          />
        )}
      </ul>
    </article>
  );
};
