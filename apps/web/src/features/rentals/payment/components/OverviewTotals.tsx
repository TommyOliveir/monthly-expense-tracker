import { StatCard } from "@/shared/components/StatCard";
import { formatCurrency } from "@/shared/lib/format";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import type { ICharge } from "../types/payment";
import { summarizeCharges } from "../utils/summarizeCharges";

interface IOverviewTotalsProps {
  tenantCharges: ICharge[];
  guestCharges: ICharge[];
}

function money(amount: number) {
  return formatCurrency(amount, RENT_CURRENCY);
}

function describeSplit(tenantAmount: number, guestAmount: number) {
  return `Tenants ${money(tenantAmount)} · Guests ${money(guestAmount)}`;
}

/** The month's totals for everyone, split into tenants and guests. */
export const OverviewTotals = ({
  tenantCharges,
  guestCharges,
}: IOverviewTotalsProps) => {
  const tenants = summarizeCharges(tenantCharges);
  const guests = summarizeCharges(guestCharges);
  const all = summarizeCharges([...tenantCharges, ...guestCharges]);

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <StatCard
        label="Expected"
        value={money(all.expected)}
        breakdown={describeSplit(tenants.expected, guests.expected)}
      />
      <StatCard
        label="Collected"
        value={money(all.collected)}
        breakdown={describeSplit(tenants.collected, guests.collected)}
      />
      <StatCard
        label="To collect"
        value={money(all.outstanding)}
        breakdown={describeSplit(tenants.outstanding, guests.outstanding)}
      />
    </div>
  );
};
