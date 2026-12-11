import { formatCurrency } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import type { ChargeKind, ICharge } from "../types/payment";
import { CHARGE_KIND_LABELS } from "../utils/paymentLabels";
import { totalChargesByKind } from "../utils/summarizeCharges";

interface IChargeTotalsProps {
  charges: ICharge[];
}

const KINDS = Object.keys(CHARGE_KIND_LABELS) as ChargeKind[];

function money(amount: number) {
  return formatCurrency(amount, RENT_CURRENCY);
}

/** Billed, paid and balance per kind of charge, with the total. */
export const ChargeTotals = ({ charges }: IChargeTotalsProps) => {
  const { rows, total } = totalChargesByKind(charges, KINDS);

  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-sm tabular-nums">
        <caption className="sr-only">Totals so far by kind of charge</caption>
        <thead className="text-muted-foreground">
          <tr className="border-b">
            <th scope="col" className="px-2 sm:px-3 py-2 text-left font-medium">
              <span className="sr-only">Kind</span>
            </th>
            {/* Phones fit three amounts: billed is paid plus balance. */}
            <th
              scope="col"
              className="hidden px-2 sm:px-3 py-2 text-right font-medium sm:table-cell"
            >
              Billed
            </th>
            <th
              scope="col"
              className="px-2 sm:px-3 py-2 text-right font-medium"
            >
              Paid
            </th>
            <th
              scope="col"
              className="px-2 sm:px-3 py-2 text-right font-medium"
            >
              Balance
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.kind}>
              <th
                scope="row"
                className="px-2 sm:px-3 py-1.5 text-left font-normal"
              >
                {CHARGE_KIND_LABELS[row.kind]}
              </th>
              <td className="hidden px-2 sm:px-3 py-1.5 text-right sm:table-cell">
                {money(row.billed)}
              </td>
              <td className="px-2 sm:px-3 py-1.5 text-right">
                {money(row.paid)}
              </td>
              <td
                className={cn(
                  "px-2 sm:px-3 py-1.5 text-right",
                  row.balance === 0 && "text-muted-foreground",
                )}
              >
                {money(row.balance)}
              </td>
            </tr>
          ))}
        </tbody>
        {/* With one kind, a total would only repeat its row. */}
        {rows.length > 1 && (
          <tfoot className="font-medium">
            <tr className="border-t">
              <th
                scope="row"
                className="px-2 sm:px-3 py-2 text-left font-medium"
              >
                Total
              </th>
              <td className="hidden px-2 sm:px-3 py-2 text-right sm:table-cell">
                {money(total.billed)}
              </td>
              <td className="px-2 sm:px-3 py-2 text-right">
                {money(total.paid)}
              </td>
              <td className="px-2 sm:px-3 py-2 text-right">
                {money(total.balance)}
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
};
