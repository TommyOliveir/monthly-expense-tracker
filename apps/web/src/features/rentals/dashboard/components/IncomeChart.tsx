import { formatMonthLabel, formatShortMonth } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import type { IDashboardMonth } from "../types/dashboard";
import { getChartMax, money } from "../utils/describeSummary";

interface IIncomeChartProps {
  months: IDashboardMonth[];
}

interface IBarProps {
  value: number;
  max: number;
  className: string;
}

const Bar = ({ value, max, className }: IBarProps) => {
  return (
    <div
      className={cn("w-full max-w-6 rounded-t-sm", className)}
      // At least a sliver, so a month with a little income still shows.
      style={{ height: value > 0 ? `max(${(value / max) * 100}%, 2px)` : 0 }}
    />
  );
};

/**
 * Income next to repair costs for each month, as plain bars. Screen readers
 * get the same numbers as a table.
 */
export const IncomeChart = ({ months }: IIncomeChartProps) => {
  const max = getChartMax(months);
  const lastIndex = months.length - 1;

  return (
    <figure className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:p-5">
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="font-medium">Income and repair costs</span>
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <span aria-hidden className="size-2.5 rounded-sm bg-brand" />
          Rental income
        </span>
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <span aria-hidden className="size-2.5 rounded-sm bg-destructive/70" />
          Repair costs
        </span>
      </figcaption>

      <div aria-hidden className="grid h-40 grid-cols-6 items-end gap-2">
        {months.map((month) => (
          <div
            key={`${month.year}-${month.month}`}
            className="flex h-full items-end justify-center gap-1"
            title={`${formatMonthLabel(month)}: ${money(month.rentalIncome)} income, ${money(month.maintenanceExpenses)} repairs`}
          >
            <Bar value={month.rentalIncome} max={max} className="bg-brand" />
            <Bar
              value={month.maintenanceExpenses}
              max={max}
              className="bg-destructive/70"
            />
          </div>
        ))}
      </div>
      <div aria-hidden className="grid grid-cols-6 gap-2 border-t pt-2">
        {months.map((month, index) => (
          <span
            key={`${month.year}-${month.month}`}
            className={cn(
              "text-center text-xs text-muted-foreground",
              index === lastIndex && "font-medium text-foreground",
            )}
          >
            {formatShortMonth(month)}
          </span>
        ))}
      </div>

      <table className="sr-only">
        <caption>Rental income and repair costs per month</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Rental income</th>
            <th scope="col">Repair costs</th>
          </tr>
        </thead>
        <tbody>
          {months.map((month) => (
            <tr key={`${month.year}-${month.month}`}>
              <th scope="row">{formatMonthLabel(month)}</th>
              <td>{money(month.rentalIncome)}</td>
              <td>{money(month.maintenanceExpenses)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
};
