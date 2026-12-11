import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  compareYearMonth,
  getCurrentYearMonth,
  parseYearMonth,
  toYearMonthParam,
  type IYearMonth,
} from "@/shared/lib/yearMonth";

const MONTH_PARAM = "month";

/**
 * The viewed month lives in `?month=YYYY-MM` so refresh and back/forward keep
 * it. `getCurrentMonth` decides what "this month" is: the device's for the
 * personal tracker, Manila's (`getManilaYearMonth`) for the rentals.
 */
export function useSelectedMonth(
  getCurrentMonth: () => IYearMonth = getCurrentYearMonth,
) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const currentMonth = getCurrentMonth();
  const selectedMonth =
    parseYearMonth(searchParams.get(MONTH_PARAM)) ?? currentMonth;

  const setSelectedMonth = (next: IYearMonth) => {
    const params = new URLSearchParams(searchParams.toString());

    if (compareYearMonth(next, getCurrentMonth()) === 0) {
      params.delete(MONTH_PARAM);
    } else {
      params.set(MONTH_PARAM, toYearMonthParam(next));
    }

    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return { selectedMonth, currentMonth, setSelectedMonth };
}
